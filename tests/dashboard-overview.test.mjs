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

test("overview includes the reference modules, revenue chart, food activity, and pending approvals", () => {
  const page = read("src/app/dashboard/page.tsx");
  const styles = read("src/app/dashboard/dashboard.css");

  for (const moduleName of ["Ecommerce", "Artisans", "Storage Space", "Agents", "Spacekoins", "Reward Systems"]) {
    assert.ok(page.includes(`label: "${moduleName}"`));
  }
  assert.match(page, /Revenue performance/);
  assert.match(page, /revenue-performance-grid/);
  assert.match(page, /Six-module performance/);
  assert.match(page, /Bars show data availability, not revenue share/);
  assert.match(page, /moduleCards\.map\(\(module, index\)/);
  assert.match(styles, /grid-template-columns: minmax\(0, 1\.35fr\) minmax\(360px, 0\.9fr\)/);
  assert.match(styles, /revenue-performance-grid \{\s+grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(page, /role="progressbar"/);
  assert.match(page, /Recent Food Activity/);
  assert.match(page, /Food activity is not connected to this admin yet/);
  assert.match(page, /Pending Approvals/);
  assert.match(page, /pendingProductsResult/);
});

test("sidebar keeps existing routes and marks unsupported reference modules as unavailable", () => {
  const sidebar = read("src/components/sidebar-nav.tsx");

  assert.match(sidebar, /label: "Overview"/);
  assert.doesNotMatch(sidebar, /label: "Dashboard"/);
  for (const label of ["Accommodation", "Food", "Events", "Free Giveaways", "Community Networking", "Banner Ad", "Ads Management", "System Settings"]) {
    assert.ok(sidebar.includes(`label: "${label}"`));
  }
  assert.match(sidebar, /aria-disabled="true"/);
  for (const route of ["/dashboard/orders", "/dashboard/vendors", "/dashboard/products", "/dashboard/users", "/dashboard/audit", "/dashboard/shipments"]) {
    assert.ok(sidebar.includes(route));
  }
});

test("dashboard overview uses SpaciMore Centre naming and the WAT clock", () => {
  const page = read("src/app/dashboard/page.tsx");
  const locationTime = read("src/components/dashboard-location-time.tsx");

  assert.match(page, /eyebrow">SpaciMore Centre/);
  assert.match(page, /overview-metrics-title">Spacimore overview/);
  assert.match(locationTime, /timeZone: clockTimeZone/);
  assert.match(locationTime, /Africa\/Lagos/);
  assert.match(locationTime, /navigator\.geolocation\.getCurrentPosition/);
});
