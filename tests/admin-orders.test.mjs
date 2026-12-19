import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("operations staff can read orders but do not inherit unrelated admin permissions", () => {
  const permissions = read("src/lib/auth/permissions.ts");
  assert.match(permissions, /"orders\.read"/);
  assert.match(permissions, /"users\.read"/);
  assert.match(permissions, /rpc\("admin_get_permissions"\)/);
  assert.doesNotMatch(permissions, /adminRoles|getAdminRole|\bcan\(/);
  assert.match(read("src/lib/auth/require-admin.ts"), /admin_get_current_staff_role/);
});

test("order access is read-only and restricted to approved staff roles", () => {
  const migration = read("supabase/migrations/20261201000000_admin_order_access.sql");
  assert.match(migration, /admin_has_role\('super_admin', 'support', 'operations'\)/);
  assert.match(migration, /id in \(select marketplace_orders\.buyer_id from public\.orders as marketplace_orders\)/);
  assert.doesNotMatch(migration, /grant (insert|update|delete)/i);

  const page = read("src/app/dashboard/(marketplace)/orders/page.tsx");
  assert.match(page, /requirePermission\("orders\.read"\)/);
  assert.match(page, /const pageSize = 25/);
  assert.match(page, /\.range\(\(pageNumber - 1\) \* pageSize, pageNumber \* pageSize - 1\)/);
  assert.match(page, /order-queue-note/);
  assert.match(page, /const orderStatuses = \["pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"\]/);
  assert.match(page, /const paymentStatuses = \["pending", "paid", "failed"\]/);
  assert.match(page, /query = query\.eq\("status", activeStatus\)/);
  assert.match(page, /query = query\.eq\("payment_status", activePayment\)/);
  assert.match(page, /isFulfillmentAttention\(order\)/);
  assert.match(page, /Search order reference or customer email/);
  assert.match(page, /dashboard\/orders\/\$\{order\.id\}/);
  assert.doesNotMatch(page, /\.(insert|update|delete)\(/);

  const detail = read("src/app/dashboard/(marketplace)/orders/[id]/page.tsx");
  assert.match(detail, /requirePermission\("orders\.read"\)/);
  assert.match(detail, /uuidPattern\.test\(id\)/);
  assert.match(detail, /getNextCheck\(order\.status\)/);
  assert.match(detail, /No recognized delivery-address fields are recorded/);
  assert.doesNotMatch(detail, /\.(insert|update|delete)\(/);

  assert.match(read("src/app/dashboard/(marketplace)/users/page.tsx"), /requirePermission\("users\.read"\)/);
  assert.match(read("src/app/dashboard/(overview)/page.tsx"), /hasPermission\("orders\.read"\)/);
  assert.match(read("src/app/dashboard/(marketplace)/marketplace/page.tsx"), /hasPermission\("shipments\.read"\)/);
});

test("operations links are permission-filtered in the staff navigation", () => {
  const navigation = read("src/components/sidebar-nav.tsx");
  const layout = read("src/components/admin-dashboard-layout.tsx");
  assert.match(navigation, /group: "Operations"/);
  assert.match(navigation, /permission\?: Permission/);
  assert.match(navigation, /allowedPermissions\.includes\(item\.permission\)/);
  assert.match(layout, /getGrantedPermissions\(\)/);
  assert.doesNotMatch(layout, /permissionNames\.map|hasPermission\(permission\)/);
});
