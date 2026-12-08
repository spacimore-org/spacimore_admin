import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("audit records derive their actor from the verified session and restrict internal writes", () => {
  const migration = read("supabase/migrations/20261202090000_admin_audit_security.sql");

  assert.match(migration, /security definer\s+set search_path = ''/i);
  assert.match(migration, /auth\.uid\(\)\s*,\s*auth\.jwt\(\)\s*->>\s*'email'/i);
  assert.match(migration, /admin_has_role\('super_admin', 'moderator'\)/);
  assert.doesNotMatch(migration, /p_actor_(?:id|email)/i);
  assert.match(
    migration,
    /revoke all on function public\.record_admin_action\(text, text, text, jsonb\) from public, anon, authenticated/i,
  );
  assert.doesNotMatch(
    migration,
    /grant execute on function public\.record_admin_action\(text, text, text, jsonb\) to authenticated/i,
  );
});

test("audit table is append-only to application roles and readable only by super admins", () => {
  const migration = read("supabase/migrations/20261202090000_admin_audit_security.sql");

  assert.match(
    migration,
    /revoke all on table public\.admin_audit_log from public, anon, authenticated/i,
  );
  assert.match(migration, /grant select on table public\.admin_audit_log to authenticated/i);
  assert.match(
    migration,
    /for select\s+to authenticated\s+using \(public\.admin_has_role\('super_admin'\)\)/i,
  );
  assert.doesNotMatch(
    migration,
    /grant\s+(?:insert|update|delete)\s+on\s+table public\.admin_audit_log/i,
  );
});

test("audit events validate action, entity, identifiers, and bounded event-specific details", () => {
  const migration = read("supabase/migrations/20261202090000_admin_audit_security.sql");

  for (const event of [
    "vendor.approved",
    "vendor.rejected",
    "product.live",
    "product.rejected",
    "category.create",
    "category.update",
  ]) {
    assert.ok(migration.includes(`'${event}'`), `expected allowlisted event ${event}`);
  }
  assert.match(migration, /invalid audit event/);
  assert.match(migration, /invalid audit details/);
  assert.match(migration, /p_entity_id !~\*/);
  assert.match(migration, /char_length\(p_details ->> 'note'\) > 1000/);
  assert.match(migration, /safe_details := jsonb_build_object\('previous_status'/);
  assert.match(migration, /safe_details := jsonb_build_object\('is_active'/);
});

test("existing metadata is scrubbed and the audit page renders only safe fields", () => {
  const migration = read("supabase/migrations/20261202090000_admin_audit_security.sql");
  const page = read("src/app/dashboard/(overview)/audit/page.tsx");
  const foundation = read("supabase/migrations/20261130085000_admin_foundation.sql");
  const approvals = read("supabase/migrations/20261130090000_admin_vendor_approvals.sql");
  const catalog = read("supabase/migrations/20261130110000_admin_catalog.sql");

  assert.match(migration, /set details = sanitized\.safe_details/);
  assert.doesNotMatch(migration, /jsonb_build_object\('note'/);
  assert.match(page, /value\.previous_status/);
  assert.match(page, /value\.is_active/);
  assert.match(page, /auditSummary\(entry\.details\)/);
  assert.doesNotMatch(page, /entry\.details\?\.note/);
  assert.match(approvals, /perform public\.record_admin_action/);
  assert.match(catalog, /perform public\.record_admin_action/g);
  assert.match(foundation, /create table if not exists public\.admin_audit_log/);
});

test("vendor, product, and category events are written only after their successful mutation", () => {
  const approvals = read("supabase/migrations/20261130090000_admin_vendor_approvals.sql");
  const catalog = read("supabase/migrations/20261130110000_admin_catalog.sql");
  const vendorAction = read("src/app/dashboard/(marketplace)/vendors/actions.ts");
  const productAction = read("src/app/dashboard/(marketplace)/products/actions.ts");
  const categoryAction = read("src/app/dashboard/(marketplace)/categories/actions.ts");
  const categoryFunction = catalog.slice(catalog.indexOf("create or replace function public.save_category"));
  const productFunction = catalog.slice(0, catalog.indexOf("create or replace function public.save_category"));

  assert.ok(approvals.indexOf("update public.vendor_profiles") < approvals.indexOf("perform public.record_admin_action"));
  assert.ok(productFunction.indexOf("update public.products") < productFunction.indexOf("perform public.record_admin_action"));
  assert.ok(categoryFunction.indexOf("insert into public.categories") < categoryFunction.indexOf("perform public.record_admin_action"));

  for (const action of [vendorAction, productAction, categoryAction]) {
    assert.ok(action.indexOf("if (error)") < action.lastIndexOf("revalidatePath("));
    assert.match(action, /rpc\("(review_vendor|review_product|save_category)"/);
  }
});
