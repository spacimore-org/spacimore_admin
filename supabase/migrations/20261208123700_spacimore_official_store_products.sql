-- Keep platform-owned catalog management separate from vendor submissions.

alter table public.vendor_profiles
  add column if not exists is_platform_store boolean not null default false;

create unique index if not exists vendor_profiles_single_platform_store_idx
  on public.vendor_profiles (is_platform_store)
  where is_platform_store;

create or replace function public.protect_platform_store_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_platform_store and not public.admin_has_role('super_admin') then
      raise exception 'not authorized to change platform store ownership' using errcode = '42501';
    end if;
  elsif new.is_platform_store is distinct from old.is_platform_store then
    if not public.admin_has_role('super_admin') then
      raise exception 'not authorized to change platform store ownership' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_platform_store_flag on public.vendor_profiles;
create trigger protect_platform_store_flag
  before insert or update on public.vendor_profiles
  for each row execute function public.protect_platform_store_flag();

create or replace function public.admin_get_platform_store()
returns table(user_id uuid, store_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or (not public.admin_has_permission('products.read') and not public.admin_has_permission('vendors.read'))
  then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select v.user_id, v.store_name
  from public.vendor_profiles as v
  where v.is_platform_store;
end;
$$;

revoke all on function public.admin_get_platform_store() from public, anon;
grant execute on function public.admin_get_platform_store() to authenticated;

create or replace function public.admin_list_platform_store_candidates()
returns table(user_id uuid, store_name text, business_name text, legal_full_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select v.user_id, v.store_name, v.business_name, v.legal_full_name
  from public.vendor_profiles as v
  where v.verification_status = 'approved'
    and not v.is_platform_store
    and lower(btrim(coalesce(v.store_name, ''))) = 'spacimore official store'
    and not exists (
      select 1 from public.products as p where p.vendor_id = v.user_id
    )
  order by v.user_id;
end;
$$;

revoke all on function public.admin_list_platform_store_candidates() from public, anon;
grant execute on function public.admin_list_platform_store_candidates() to authenticated;

create or replace function public.admin_set_platform_store(p_vendor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_store_id uuid;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select v.user_id into current_store_id
  from public.vendor_profiles as v
  where v.is_platform_store
  for update;

  if current_store_id is not null then
    if current_store_id = p_vendor_id then
      return;
    end if;
    raise exception 'SpaciMore Official Store is already configured' using errcode = '22023';
  end if;

  perform 1
  from public.vendor_profiles as v
  where v.user_id = p_vendor_id
    and v.verification_status = 'approved'
    and not v.is_platform_store
    and lower(btrim(coalesce(v.store_name, ''))) = 'spacimore official store'
    and not exists (
      select 1 from public.products as p where p.vendor_id = v.user_id
    )
  for update;
  if not found then
    raise exception 'eligible SpaciMore Official Store account not found' using errcode = '23503';
  end if;

  update public.vendor_profiles
  set is_platform_store = true
  where user_id = p_vendor_id;

  insert into public.admin_audit_log (
    actor_id, actor_email, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    'platform_store.configured',
    'vendor_profile',
    p_vendor_id::text,
    jsonb_build_object('store_name', 'SpaciMore Official Store')
  );
end;
$$;

revoke all on function public.admin_set_platform_store(uuid) from public, anon;
grant execute on function public.admin_set_platform_store(uuid) to authenticated;

create or replace function public.is_platform_store_vendor(p_vendor_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return auth.uid() is not null
    and (auth.uid() = p_vendor_id or public.admin_has_role('super_admin', 'catalog_manager'))
    and exists (
    select 1 from public.vendor_profiles as v
    where v.user_id = p_vendor_id and v.is_platform_store
  );
end;
$$;

revoke all on function public.is_platform_store_vendor(uuid) from public, anon;
grant execute on function public.is_platform_store_vendor(uuid) to authenticated;

create or replace function public.admin_record_platform_product_change(
  p_action text,
  p_product_id uuid,
  p_previous_status text,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.admin_has_role('super_admin', 'catalog_manager') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_action not in (
    'platform_product.created',
    'platform_product.updated',
    'platform_product.archived',
    'platform_product.deleted',
    'platform_product.restored'
  ) then
    raise exception 'invalid product audit event' using errcode = '22023';
  end if;

  insert into public.admin_audit_log (
    actor_id, actor_email, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    p_action,
    'platform_product',
    p_product_id::text,
    jsonb_build_object('previous_status', p_previous_status, 'status', p_status)
  );
end;
$$;

revoke all on function public.admin_record_platform_product_change(text, uuid, text, text)
  from public, anon, authenticated;

create or replace function public.admin_create_platform_product(
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price_kobo bigint,
  p_stock_quantity integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  store_id uuid;
  created_product_id uuid;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin', 'catalog_manager') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select v.user_id into store_id
  from public.vendor_profiles as v
  where v.is_platform_store;
  if store_id is null then
    raise exception 'SpaciMore Official Store is not configured' using errcode = 'P0002';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories where id = p_category_id and is_active
  ) then
    raise exception 'active category not found' using errcode = '23503';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 160
    or (p_description is not null and char_length(p_description) > 5000)
    or p_price_kobo is null or p_price_kobo <= 0
    or p_stock_quantity is null or p_stock_quantity < 0 or p_stock_quantity > 999999
  then
    raise exception 'invalid product details' using errcode = '22023';
  end if;

  insert into public.products (
    vendor_id, category_id, name, description, price_kobo, stock_quantity, status
  )
  values (
    store_id,
    p_category_id,
    btrim(p_name),
    nullif(btrim(coalesce(p_description, '')), ''),
    p_price_kobo,
    p_stock_quantity,
    'live'
  )
  returning id into created_product_id;

  perform public.admin_record_platform_product_change(
    'platform_product.created', created_product_id, null, 'live'
  );
  return created_product_id;
end;
$$;

revoke all on function public.admin_create_platform_product(uuid, text, text, bigint, integer)
  from public, anon;
grant execute on function public.admin_create_platform_product(uuid, text, text, bigint, integer)
  to authenticated;

create or replace function public.admin_update_platform_product(
  p_product_id uuid,
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price_kobo bigint,
  p_stock_quantity integer
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  store_id uuid;
  previous_status text;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin', 'catalog_manager') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select v.user_id into store_id from public.vendor_profiles as v where v.is_platform_store;
  if store_id is null then
    raise exception 'SpaciMore Official Store is not configured' using errcode = 'P0002';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 160
    or (p_description is not null and char_length(p_description) > 5000)
    or p_price_kobo is null or p_price_kobo <= 0
    or p_stock_quantity is null or p_stock_quantity < 0 or p_stock_quantity > 999999
  then
    raise exception 'invalid product details' using errcode = '22023';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories where id = p_category_id
  ) then
    raise exception 'category not found' using errcode = '23503';
  end if;

  select p.status into previous_status
  from public.products as p
  where p.id = p_product_id and p.vendor_id = store_id
  for update;
  if not found then
    raise exception 'SpaciMore product not found' using errcode = 'P0002';
  end if;
  if previous_status = 'archived' then
    raise exception 'archived products cannot be edited' using errcode = '22023';
  end if;

  update public.products
  set category_id = p_category_id,
      name = btrim(p_name),
      description = nullif(btrim(coalesce(p_description, '')), ''),
      price_kobo = p_price_kobo,
      stock_quantity = p_stock_quantity,
      status = 'live',
      review_note = null,
      reviewed_by = null,
      reviewed_at = null
  where id = p_product_id and vendor_id = store_id;

  perform public.admin_record_platform_product_change(
    'platform_product.updated', p_product_id, previous_status, 'live'
  );
  return 'live';
end;
$$;

revoke all on function public.admin_update_platform_product(uuid, uuid, text, text, bigint, integer)
  from public, anon;
grant execute on function public.admin_update_platform_product(uuid, uuid, text, text, bigint, integer)
  to authenticated;

create or replace function public.admin_remove_platform_product(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  store_id uuid;
  previous_status text;
  image_paths text[];
begin
  if auth.uid() is null or not public.admin_has_role('super_admin', 'catalog_manager') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select v.user_id into store_id from public.vendor_profiles as v where v.is_platform_store;
  if store_id is null then
    raise exception 'SpaciMore Official Store is not configured' using errcode = 'P0002';
  end if;

  select p.status into previous_status
  from public.products as p
  where p.id = p_product_id and p.vendor_id = store_id
  for update;
  if not found then
    raise exception 'SpaciMore product not found' using errcode = 'P0002';
  end if;
  if previous_status = 'archived' then
    raise exception 'product is already archived' using errcode = '22023';
  end if;

  select coalesce(array_agg(i.storage_path order by i.position), array[]::text[])
  into image_paths
  from public.product_images as i
  where i.product_id = p_product_id;

  if previous_status in ('draft', 'rejected')
    and not exists (select 1 from public.order_items where product_id = p_product_id)
  then
    delete from public.products where id = p_product_id and vendor_id = store_id;
    perform public.admin_record_platform_product_change(
      'platform_product.deleted', p_product_id, previous_status, 'deleted'
    );
    return jsonb_build_object('disposition', 'deleted', 'storage_paths', image_paths);
  end if;

  update public.products set status = 'archived'
  where id = p_product_id and vendor_id = store_id;
  perform public.admin_record_platform_product_change(
    'platform_product.archived', p_product_id, previous_status, 'archived'
  );
  return jsonb_build_object('disposition', 'archived', 'storage_paths', array[]::text[]);
end;
$$;

revoke all on function public.admin_remove_platform_product(uuid) from public, anon;
grant execute on function public.admin_remove_platform_product(uuid) to authenticated;

create or replace function public.admin_restore_platform_product(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  store_id uuid;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin', 'catalog_manager') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select v.user_id into store_id from public.vendor_profiles as v where v.is_platform_store;
  if store_id is null then
    raise exception 'SpaciMore Official Store is not configured' using errcode = 'P0002';
  end if;

  update public.products
  set status = 'live', review_note = null, reviewed_by = null, reviewed_at = null
  where id = p_product_id and vendor_id = store_id and status = 'archived';
  if not found then
    if not exists (
      select 1 from public.products where id = p_product_id and vendor_id = store_id
    ) then
      raise exception 'SpaciMore product not found' using errcode = 'P0002';
    end if;
    raise exception 'only archived products can be restored' using errcode = '22023';
  end if;

  perform public.admin_record_platform_product_change(
    'platform_product.restored', p_product_id, 'archived', 'live'
  );
end;
$$;

revoke all on function public.admin_restore_platform_product(uuid) from public, anon;
grant execute on function public.admin_restore_platform_product(uuid) to authenticated;

-- Vendor accounts cannot modify SpaciMore-owned listings or their images.
drop policy if exists "Approved vendors can create products" on public.products;
create policy "Approved vendors can create products"
  on public.products for insert to authenticated
  with check (
    (select auth.uid()) = vendor_id
    and status in ('draft', 'pending')
    and reviewed_by is null and reviewed_at is null and review_note is null
    and exists (
      select 1 from public.vendor_profiles as v
      where v.user_id = (select auth.uid())
        and v.verification_status = 'approved'
        and not v.is_platform_store
    )
  );

drop policy if exists "Vendors can edit unpublished products" on public.products;
drop policy if exists "Vendors can edit products for review" on public.products;
create policy "Vendors can edit products for review"
  on public.products for update to authenticated
  using (
    (select auth.uid()) = vendor_id
    and status in ('draft', 'pending', 'rejected', 'live')
    and exists (
      select 1 from public.vendor_profiles as v
      where v.user_id = (select auth.uid()) and not v.is_platform_store
    )
  )
  with check (
    (select auth.uid()) = vendor_id
    and status in ('draft', 'pending')
    and reviewed_by is null and reviewed_at is null and review_note is null
    and exists (
      select 1 from public.vendor_profiles as v
      where v.user_id = (select auth.uid()) and not v.is_platform_store
    )
  );

drop policy if exists "Vendors can delete unpublished products" on public.products;
create policy "Vendors can delete unpublished products"
  on public.products for delete to authenticated
  using (
    (select auth.uid()) = vendor_id
    and status in ('draft', 'rejected')
    and exists (
      select 1 from public.vendor_profiles as v
      where v.user_id = (select auth.uid()) and not v.is_platform_store
    )
  );

drop policy if exists "Vendors can manage images of unpublished products" on public.product_images;
create policy "Vendors can manage images of unpublished products"
  on public.product_images for all to authenticated
  using (
    exists (
      select 1 from public.products as p
      join public.vendor_profiles as v on v.user_id = p.vendor_id
      where p.id = product_images.product_id
        and p.vendor_id = (select auth.uid())
        and p.status in ('draft', 'pending', 'rejected')
        and not v.is_platform_store
    )
  )
  with check (
    exists (
      select 1 from public.products as p
      join public.vendor_profiles as v on v.user_id = p.vendor_id
      where p.id = product_images.product_id
        and p.vendor_id = (select auth.uid())
        and p.status in ('draft', 'pending', 'rejected')
        and not v.is_platform_store
    )
  );

drop policy if exists "Vendors can add images to their live products" on public.product_images;
create policy "Vendors can add images to their live products"
  on public.product_images for insert to authenticated
  with check (
    exists (
      select 1 from public.products as p
      join public.vendor_profiles as v on v.user_id = p.vendor_id
      where p.id = product_images.product_id
        and p.vendor_id = (select auth.uid())
        and p.status = 'live'
        and v.verification_status = 'approved'
        and not v.is_platform_store
    )
  );

drop policy if exists "Super admins can manage product images" on public.product_images;
drop policy if exists "Catalog managers can manage official store images" on public.product_images;
create policy "Catalog managers can manage official store images"
  on public.product_images for all to authenticated
  using (
    public.admin_has_role('super_admin', 'catalog_manager')
    and exists (select 1 from public.products as p
      where p.id = product_images.product_id and public.is_platform_store_vendor(p.vendor_id))
  )
  with check (
    public.admin_has_role('super_admin', 'catalog_manager')
    and exists (select 1 from public.products as p
      where p.id = product_images.product_id and public.is_platform_store_vendor(p.vendor_id))
  );

drop policy if exists "Super admins can upload product images" on storage.objects;
drop policy if exists "Catalog managers can upload official store images" on storage.objects;
create policy "Catalog managers can upload official store images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and public.admin_has_role('super_admin', 'catalog_manager')
    and exists (
      select 1 from public.products as p
      where p.id::text = (storage.foldername(storage.objects.name))[2]
        and p.vendor_id::text = (storage.foldername(storage.objects.name))[1]
        and public.is_platform_store_vendor(p.vendor_id)
    )
  );

drop policy if exists "Super admins can remove product images" on storage.objects;
drop policy if exists "Catalog managers can remove official store images" on storage.objects;
create policy "Catalog managers can remove official store images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'product-images'
    and public.admin_has_role('super_admin', 'catalog_manager')
    and exists (
      select 1 from public.products as p
      where p.id::text = (storage.foldername(storage.objects.name))[2]
        and p.vendor_id::text = (storage.foldername(storage.objects.name))[1]
        and public.is_platform_store_vendor(p.vendor_id)
    )
  );

drop policy if exists "Vendors can upload product images" on storage.objects;
create policy "Vendors can upload product images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(storage.objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.products as p
      join public.vendor_profiles as v on v.user_id = p.vendor_id
      where p.id::text = (storage.foldername(storage.objects.name))[2]
        and p.vendor_id = (select auth.uid())
        and v.verification_status = 'approved'
        and not v.is_platform_store
    )
  );

drop policy if exists "Vendors can remove their product images" on storage.objects;
create policy "Vendors can remove their product images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(storage.objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.products as p
      join public.vendor_profiles as v on v.user_id = p.vendor_id
      where p.id::text = (storage.foldername(storage.objects.name))[2]
        and p.vendor_id = (select auth.uid())
        and not v.is_platform_store
    )
  );

create or replace function public.review_product(
  p_product_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_status text;
  clean_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not public.admin_has_permission('products.review') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_decision not in ('live', 'rejected') then
    raise exception 'invalid decision' using errcode = '22023';
  end if;
  if p_decision = 'rejected' and clean_note is null then
    raise exception 'a reason is required to reject a product' using errcode = '22023';
  end if;

  select p.status into previous_status
  from public.products as p
  join public.vendor_profiles as v on v.user_id = p.vendor_id
  where p.id = p_product_id and not v.is_platform_store
  for update of p;
  if not found then
    raise exception 'vendor product not found' using errcode = 'P0002';
  end if;
  if previous_status <> 'pending' then
    raise exception 'only pending vendor products can be reviewed' using errcode = '22023';
  end if;

  update public.products
  set status = p_decision, reviewed_by = auth.uid(),
      reviewed_at = now(), review_note = clean_note
  where id = p_product_id;

  perform public.record_admin_action(
    'product.' || p_decision,
    'product',
    p_product_id::text,
    jsonb_build_object('previous_status', previous_status, 'note', clean_note)
  );
end;
$$;

revoke all on function public.review_product(uuid, text, text) from public, anon;
grant execute on function public.review_product(uuid, text, text) to authenticated;

-- External-vendor earnings exclude sales owned by SpaciMore; GMV and commission
-- remain marketplace-wide totals.
create or replace function public.admin_get_finance_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_gmv_kobo numeric;
  v_commission_kobo numeric;
  v_vendor_earnings_kobo numeric;
  v_paid_order_count bigint;
  v_max_safe_integer numeric := 9007199254740991;
begin
  if not public.admin_has_role('super_admin', 'finance') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select coalesce(sum(o.subtotal_kobo), 0),
         coalesce(sum(o.commission_kobo), 0),
         count(*)
  into v_gmv_kobo, v_commission_kobo, v_paid_order_count
  from public.orders as o
  where o.payment_status = 'paid';

  select coalesce(sum(oi.vendor_subtotal_kobo), 0)
  into v_vendor_earnings_kobo
  from public.order_items as oi
  join public.orders as o on o.id = oi.order_id
  join public.vendor_profiles as v on v.user_id = oi.vendor_id
  where o.payment_status = 'paid' and not v.is_platform_store;

  if v_gmv_kobo < 0 or v_gmv_kobo > v_max_safe_integer
    or v_commission_kobo < 0 or v_commission_kobo > v_max_safe_integer
    or v_vendor_earnings_kobo < 0 or v_vendor_earnings_kobo > v_max_safe_integer
    or v_paid_order_count > v_max_safe_integer
  then
    raise exception 'financial totals exceed the supported range' using errcode = '22003';
  end if;

  return jsonb_build_object(
    'gmv_kobo', v_gmv_kobo,
    'commission_kobo', v_commission_kobo,
    'vendor_earnings_kobo', v_vendor_earnings_kobo,
    'paid_order_count', v_paid_order_count
  );
end;
$$;

create or replace function public.admin_get_vendor_earnings(
  p_date_from date default null,
  p_date_to date default null,
  p_seller_type text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_rows jsonb;
  v_max_safe_integer numeric := 9007199254740991;
begin
  if not public.admin_has_role('super_admin', 'finance') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if (p_date_from is not null and p_date_to is not null and p_date_from > p_date_to)
    or (p_seller_type is not null and p_seller_type not in ('individual', 'business'))
  then
    raise exception 'invalid vendor earnings filters' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.order_items as oi
    join public.orders as o on o.id = oi.order_id
    join public.vendor_profiles as v on v.user_id = oi.vendor_id
    where o.payment_status = 'paid'
      and oi.vendor_id is not null
      and not v.is_platform_store
      and (p_date_from is null or o.created_at >= (p_date_from::timestamp at time zone 'UTC'))
      and (p_date_to is null or o.created_at < ((p_date_to + 1)::timestamp at time zone 'UTC'))
      and (p_seller_type is null or v.seller_type = p_seller_type)
    group by oi.vendor_id
    having sum(oi.vendor_subtotal_kobo) < 0
      or sum(oi.vendor_subtotal_kobo) > v_max_safe_integer
      or sum(oi.quantity) > v_max_safe_integer
  ) then
    raise exception 'vendor earnings exceed the supported range' using errcode = '22003';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'vendor_id', totals.vendor_id,
    'vendor_name', totals.vendor_name,
    'seller_type', totals.seller_type,
    'total_earnings_kobo', totals.total_earnings_kobo,
    'item_count', totals.item_count,
    'first_order_date', totals.first_order_date,
    'last_order_date', totals.last_order_date
  ) order by totals.total_earnings_kobo desc, totals.vendor_name, totals.vendor_id), '[]'::jsonb)
  into v_rows
  from (
    select
      oi.vendor_id,
      coalesce(nullif(v.store_name, ''), nullif(v.business_name, ''), nullif(v.legal_full_name, ''), 'Vendor unavailable') as vendor_name,
      v.seller_type,
      sum(oi.vendor_subtotal_kobo) as total_earnings_kobo,
      sum(oi.quantity) as item_count,
      min(o.created_at) as first_order_date,
      max(o.created_at) as last_order_date
    from public.order_items as oi
    join public.orders as o on o.id = oi.order_id
    join public.vendor_profiles as v on v.user_id = oi.vendor_id
    where o.payment_status = 'paid'
      and oi.vendor_id is not null
      and not v.is_platform_store
      and (p_date_from is null or o.created_at >= (p_date_from::timestamp at time zone 'UTC'))
      and (p_date_to is null or o.created_at < ((p_date_to + 1)::timestamp at time zone 'UTC'))
      and (p_seller_type is null or v.seller_type = p_seller_type)
    group by oi.vendor_id, v.store_name, v.business_name, v.legal_full_name, v.seller_type
  ) as totals;

  return v_rows;
end;
$$;

revoke all on function public.admin_get_finance_overview() from public, anon, authenticated;
revoke all on function public.admin_get_vendor_earnings(date, date, text) from public, anon, authenticated;
grant execute on function public.admin_get_finance_overview() to authenticated;
grant execute on function public.admin_get_vendor_earnings(date, date, text) to authenticated;

notify pgrst, 'reload schema';
