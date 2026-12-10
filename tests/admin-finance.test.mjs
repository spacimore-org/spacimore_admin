import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("finance reporting RPCs return only paid-order aggregates to finance staff", () => {
  const migration = read("supabase/migrations/20261203020000_admin_finance_reporting.sql");

  assert.match(migration, /admin_get_finance_overview/);
  assert.match(migration, /admin_get_vendor_earnings/);
  assert.match(migration, /admin_has_role\('super_admin', 'finance'\)/);
  assert.match(migration, /o\.payment_status = 'paid'/);
  assert.match(migration, /sum\(oi\.vendor_subtotal_kobo\)/);
  assert.match(migration, /p_date_from/);
  assert.match(migration, /p_date_to/);
  assert.match(migration, /p_seller_type/);
  assert.match(migration, /grant execute on function public\.admin_get_finance_overview\(\) to authenticated/);
  assert.match(migration, /grant execute on function public\.admin_get_vendor_earnings\(date, date, text\) to authenticated/);
  assert.doesNotMatch(migration, /alter table|create policy/i);
});

test("finance pages use dedicated permissions and finance-only RPCs", () => {
  const permissions = read("src/lib/auth/permissions.ts");
  const financePage = read("src/app/dashboard/(overview)/finance/page.tsx");
  const vendorApi = read("src/app/api/admin/vendor-earnings/route.ts");
  const financeHelper = read("src/lib/admin-finance.ts");
  const officialStoreMigration = read("supabase/migrations/20261208123700_spacimore_official_store_products.sql");

  assert.match(permissions, /"finance\.read"/);
  assert.match(permissions, /"vendor_earnings\.read"/);
  assert.match(financePage, /requirePermission\("finance\.read"\)/);
  assert.match(financePage, /getPaidFinancialTotals\(supabase\)/);
  assert.match(vendorApi, /requirePermission\("vendor_earnings\.read"\)/);
  assert.match(vendorApi, /rpc\("admin_get_vendor_earnings"/);
  assert.match(financeHelper, /rpc\("admin_get_finance_overview"\)/);
  assert.doesNotMatch(vendorApi, /\.from\("order_items"\)/);
  assert.match(officialStoreMigration, /join public\.vendor_profiles as v on v\.user_id = oi\.vendor_id/);
  assert.match(officialStoreMigration, /not v\.is_platform_store/);
});
