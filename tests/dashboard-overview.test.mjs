import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("overview loads live paid financial and batched operational metrics", () => {
  const page = read("src/app/dashboard/(marketplace)/marketplace/page.tsx");
  const finance = read("src/lib/admin-finance.ts");

  assert.match(page, /getPaidFinancialTotals\(supabase\)/);
  assert.match(page, /rpc\("admin_get_marketplace_dashboard_counts"\)/);
  assert.match(page, /parseDashboardCounts\(dashboardCountsResult\.data\)/);
  for (const count of [
    "orderCount",
    "paidOrderCount",
    "pendingOrderCount",
    "fulfillmentAttentionCount",
    "stockConflictCount",
    "vendorAppCount",
    "customerCount",
    "productCount",
  ]) {
    assert.ok(page.includes(`value.${count}`));
  }
  assert.doesNotMatch(page, /\.select\("id", \{ count: "exact", head: true \}\)/);
  assert.match(page, /Recent orders/);
  assert.match(page, /Recent vendor applications/);
  assert.match(page, /Operational alerts/);
  assert.match(finance, /admin_get_finance_overview/);
  assert.match(page, /partially_refunded/);
  assert.match(page, /canReadCustomers/);
});

test("overview applies server-side permissions and reports unavailable metrics honestly", () => {
  const page = read("src/app/dashboard/(marketplace)/marketplace/page.tsx");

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
  assert.match(page, /External earnings after completed returns; not payouts/);
  for (const route of ["/dashboard/orders", "/dashboard/finance", "/dashboard/fulfillment", "/dashboard/shipments"]) {
    assert.ok(page.includes(`href="${route}"`) || page.includes(`href={canReadOrders ? "${route}"`));
  }
});

test("system services and marketplace revenue are shown in their separate dashboard areas", () => {
  const system = read("src/app/dashboard/(overview)/page.tsx");
  const marketplace = read("src/app/dashboard/(marketplace)/marketplace/page.tsx");
  const styles = read("src/app/dashboard/dashboard.css");

  for (const moduleName of ["Ecommerce", "Artisans", "Storage Space", "Agents", "Spacekoins", "Reward Systems"]) {
    assert.ok(system.includes(`label: "${moduleName}"`));
  }
  assert.match(system, /System health/);
  assert.match(system, /module-progress/);
  assert.match(marketplace, /Marketplace sales after returns/);
  assert.match(marketplace, /Revenue performance/);
  assert.match(marketplace, /revenue-performance-grid marketplace-revenue-grid/);
  assert.doesNotMatch(marketplace, /Platform commission/);
  assert.doesNotMatch(marketplace, /Recent Food Activity/);
  assert.match(styles, /grid-template-columns: minmax\(0, 1\.35fr\) minmax\(360px, 0\.9fr\)/);
  assert.match(styles, /marketplace-revenue-grid \{\s+grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(system, /role="progressbar"/);
  assert.match(marketplace, /Pending Approvals/);
  assert.match(marketplace, /pendingProductsResult/);
});

test("sidebar separates system navigation from marketplace operations", () => {
  const sidebar = read("src/components/sidebar-nav.tsx");
  const styles = read("src/app/dashboard/dashboard.css");
  const areaItems = (area) => sidebar.match(new RegExp(`${area}:\\s*\\[([\\s\\S]*?)\\r?\\n  \\](?:,\\r?\\n|\\r?\\n};)`))?.[1];
  const overviewItems = areaItems("overview");
  const marketplaceItems = areaItems("marketplace");

  assert.match(sidebar, /label: "Overview"/);
  assert.doesNotMatch(sidebar, /label: "Dashboard"/);
  assert.match(sidebar, /label: "Marketplace", icon: Store/);
  assert.match(sidebar, /href: "\/dashboard\/products"[\s\S]*label: "Vendor products"/);
  assert.match(sidebar, /href: "\/dashboard\/products\/platform"[\s\S]*label: "SpaciMore Store"/);
  assert.match(sidebar, /activeWhen: \(pathname\) => pathname === "\/dashboard\/products"/);
  assert.match(sidebar, /pathname\.startsWith\("\/dashboard\/products\/platform"\)/);
  assert.match(sidebar, /itemsByArea: Record<DashboardArea, NavItem\[]>/);
  assert.match(sidebar, /href: "\/dashboard\/system-settings", label: "System Settings"/);
  assert.ok(overviewItems);
  assert.ok(marketplaceItems);
  for (const label of ["Accommodation", "Food", "Events", "Free Giveaways", "Community Networking", "Banner Ad", "Ads Management"]) {
    assert.ok(overviewItems.includes(`label: "${label}"`));
    assert.ok(!marketplaceItems.includes(`label: "${label}"`));
  }
  for (const route of ["/dashboard/orders", "/dashboard/vendors", "/dashboard/products", "/dashboard/users", "/dashboard/audit", "/dashboard/shipments"]) {
    assert.ok(sidebar.includes(route));
  }
  assert.match(sidebar, /area !== "overview"[\s\S]*href=\{dashboardHomeHrefs\.overview\}[\s\S]*Back to main/);
  assert.match(sidebar, /ChevronLeft/);
  assert.match(styles, /\.back-to-main-icon \{[\s\S]*border-radius: 50%/);
});

test("mobile navigation drawer uses the full viewport width without a fixed panel width", () => {
  const styles = read("src/app/dashboard/dashboard.css");
  assert.match(styles, /\.mobile-nav-drawer \{[^}]*left: 0;[^}]*right: 0;/);
  assert.doesNotMatch(styles, /\.mobile-nav-drawer \{[^}]*width: \d+px/);
});

test("dashboard overview uses SpaciMore Centre naming and the WAT clock", () => {
  const overview = read("src/app/dashboard/(overview)/page.tsx");
  const marketplace = read("src/app/dashboard/(marketplace)/marketplace/page.tsx");
  const locationTime = read("src/components/dashboard-location-time.tsx");

  assert.match(overview, /eyebrow">SpaciMore Centre/);
  assert.match(overview, /SpaciMore Overview/);
  assert.match(marketplace, /Marketplace overview/);
  assert.match(locationTime, /timeZone: clockTimeZone/);
  assert.match(locationTime, /Africa\/Lagos/);
  assert.match(locationTime, /navigator\.geolocation\.getCurrentPosition/);
});
