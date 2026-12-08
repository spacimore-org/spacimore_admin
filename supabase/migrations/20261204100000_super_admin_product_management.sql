-- Super-admin product management stays behind audited RPCs and role-scoped image access.

drop policy if exists "Super admins can manage product images" on public.product_images;
create policy "Super admins can manage product images"
  on public.product_images
  for all
  to authenticated
  using (public.admin_has_role('super_admin'))
  with check (public.admin_has_role('super_admin'));

drop policy if exists "Super admins can upload product images" on storage.objects;
create policy "Super admins can upload product images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and public.admin_has_role('super_admin')
    and exists (
      select 1
      from public.products as product
      where product.id::text = (storage.foldername(storage.objects.name))[2]
        and product.vendor_id::text = (storage.foldername(storage.objects.name))[1]
    )
  );

drop policy if exists "Super admins can remove product images" on storage.objects;
create policy "Super admins can remove product images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and public.admin_has_role('super_admin')
  );

create or replace function public.admin_record_product_change(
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
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_action not in (
    'product.created',
    'product.updated',
    'product.archived',
    'product.deleted',
    'product.restored'
  ) then
    raise exception 'invalid product audit event' using errcode = '22023';
  end if;

  insert into public.admin_audit_log (
    actor_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    details
  )
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    p_action,
    'product',
    p_product_id::text,
    jsonb_build_object('previous_status', p_previous_status, 'status', p_status)
  );
end;
$$;

revoke all on function public.admin_record_product_change(text, uuid, text, text) from public, anon, authenticated;

create or replace function public.admin_create_product(
  p_vendor_id uuid,
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price_kobo bigint,
  p_stock_quantity integer,
  p_submit_for_review boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_product_id uuid;
  new_status text := case when coalesce(p_submit_for_review, false) then 'pending' else 'draft' end;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_vendor_id is null or not exists (
    select 1 from public.vendor_profiles
    where user_id = p_vendor_id and verification_status = 'approved'
  ) then
    raise exception 'approved vendor not found' using errcode = '23503';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories
    where id = p_category_id and is_active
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
    vendor_id,
    category_id,
    name,
    description,
    price_kobo,
    stock_quantity,
    status
  )
  values (
    p_vendor_id,
    p_category_id,
    btrim(p_name),
    nullif(btrim(coalesce(p_description, '')), ''),
    p_price_kobo,
    p_stock_quantity,
    new_status
  )
  returning id into created_product_id;

  perform public.admin_record_product_change('product.created', created_product_id, null, new_status);
  return created_product_id;
end;
$$;

revoke all on function public.admin_create_product(uuid, uuid, text, text, bigint, integer, boolean) from public, anon;
grant execute on function public.admin_create_product(uuid, uuid, text, text, bigint, integer, boolean) to authenticated;

create or replace function public.admin_update_product(
  p_product_id uuid,
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price_kobo bigint,
  p_stock_quantity integer,
  p_submit_for_review boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_status text;
  next_status text;
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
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

  select status into previous_status
  from public.products
  where id = p_product_id
  for update;
  if not found then
    raise exception 'product not found' using errcode = 'P0002';
  end if;
  if previous_status = 'archived' then
    raise exception 'archived products cannot be edited' using errcode = '22023';
  end if;

  next_status := case
    when previous_status in ('live', 'pending') or coalesce(p_submit_for_review, false) then 'pending'
    else 'draft'
  end;

  update public.products
  set category_id = p_category_id,
      name = btrim(p_name),
      description = nullif(btrim(coalesce(p_description, '')), ''),
      price_kobo = p_price_kobo,
      stock_quantity = p_stock_quantity,
      status = next_status,
      review_note = null,
      reviewed_by = null,
      reviewed_at = null
  where id = p_product_id;

  perform public.admin_record_product_change('product.updated', p_product_id, previous_status, next_status);
  return next_status;
end;
$$;

revoke all on function public.admin_update_product(uuid, uuid, text, text, bigint, integer, boolean) from public, anon;
grant execute on function public.admin_update_product(uuid, uuid, text, text, bigint, integer, boolean) to authenticated;

create or replace function public.admin_remove_product(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_status text;
  image_paths text[];
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select status into previous_status
  from public.products
  where id = p_product_id
  for update;
  if not found then
    raise exception 'product not found' using errcode = 'P0002';
  end if;
  if previous_status = 'archived' then
    raise exception 'product is already archived' using errcode = '22023';
  end if;

  select coalesce(array_agg(storage_path order by position), array[]::text[])
  into image_paths
  from public.product_images
  where product_id = p_product_id;

  if previous_status in ('draft', 'rejected')
    and not exists (select 1 from public.order_items where product_id = p_product_id)
  then
    delete from public.products where id = p_product_id;
    perform public.admin_record_product_change('product.deleted', p_product_id, previous_status, 'deleted');
    return jsonb_build_object('disposition', 'deleted', 'storage_paths', image_paths);
  end if;

  update public.products set status = 'archived' where id = p_product_id;
  perform public.admin_record_product_change('product.archived', p_product_id, previous_status, 'archived');
  return jsonb_build_object('disposition', 'archived', 'storage_paths', array[]::text[]);
end;
$$;

revoke all on function public.admin_remove_product(uuid) from public, anon;
grant execute on function public.admin_remove_product(uuid) to authenticated;

create or replace function public.admin_restore_product(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.admin_has_role('super_admin') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  update public.products
  set status = 'draft',
      review_note = null,
      reviewed_by = null,
      reviewed_at = null
  where id = p_product_id and status = 'archived';
  if not found then
    if not exists (select 1 from public.products where id = p_product_id) then
      raise exception 'product not found' using errcode = 'P0002';
    end if;
    raise exception 'only archived products can be restored' using errcode = '22023';
  end if;

  perform public.admin_record_product_change('product.restored', p_product_id, 'archived', 'draft');
end;
$$;

revoke all on function public.admin_restore_product(uuid) from public, anon;
grant execute on function public.admin_restore_product(uuid) to authenticated;

notify pgrst, 'reload schema';
