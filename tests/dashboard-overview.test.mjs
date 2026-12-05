import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("overview loads live paid financial and operational metrics", () => {
  const page = read("src/app/dashboard/page.tsx");
  const finance = read("src/lib/admin-finance.ts");

  assert.match(page, /getPaidFinancialTotals\(supabase\)/);
  assert.match(page, /\.select\("id", \{ count: "exact", head: true \}\)/);
  assert.match(page, /\.eq\("payment_status", "paid"\)/);
  assert.match(page, /\.or\("status\.in\.\(pending,paid\),stock_conflict\.eq\.true"\)/);
  assert.match(page, /\.eq\("verification_status", "pending"\)/);
  assert.match(page, /\.eq\("status", "pending"\)/);
  assert.match(page, /Recent orders/);
  assert.match(page, /Recent vendor applications/);
  assert.match(page, /Operational alerts/);
  assert.match(finance, /commission_kobo/);
  assert.match(finance, /vendor_subtotal_kobo/);
  assert.match(finance, /payment_status/);
  assert.doesNotMatch(page, /admin_user_directory/);
});

test("overview applies server-side permissions and reports unavailable metrics honestly", () => {
  const page = read("src/app/dashboard/page.tsx");

  for (const permission of [
    "orders.read",
    "finance.read",
    "vendor_earnings.read",
    "vendors.read",
    "products.read",
    "shipments.read",
  ]) {
    assert.match(page, new RegExp(`hasPermission\\("${permission.replace(".", "\\.")}"\\)`));
  }
  assert.match(page, /!canReadFinance \|\| financeResult\.error \|\| !financialTotals \? "—"/);
  assert.match(page, /!canReadVendorEarnings \|\| financeResult\.error \|\| !financialTotals \? "—"/);
  assert.match(page, /Unable to load dashboard financial totals/);
  assert.match(page, /Gross earnings, not settled/);
  for (const route of ["/dashboard/orders", "/dashboard/finance", "/dashboard/fulfillment", "/dashboard/shipments"]) {
    assert.ok(page.includes(`href="${route}"`) || page.includes(`href={canReadOrders ? "${route}"`));
  }
});
