import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Merchant Studio is linked from operations and role-gated by warehousing access", () => {
  const navigation = read("src/components/sidebar-nav.tsx");
  const page = read("src/app/dashboard/merchant-studio/page.tsx");
  const permissions = read("src/lib/auth/permissions.ts");

  assert.match(navigation, /href: "\/dashboard\/merchant-studio", label: "Merchant Studio", icon: Store, group: "Operations", permission: "warehousing\.read"/);
  assert.match(navigation, /label: "Merchant Warehousing"[\s\S]*?\n\s*\{ href: "\/dashboard\/merchant-studio"/);
  assert.match(page, /requirePermission\("warehousing\.read"\)/);
  assert.match(permissions, /"warehousing\.read"/);
});

test("Merchant Studio imports the dedicated operations interface and clearly labels demo data", () => {
  const page = read("src/app/dashboard/merchant-studio/page.tsx");
  const app = read("src/components/merchant-studio/MerchantStudioApp.tsx");
  const sidebar = read("src/components/merchant-studio/components/Sidebar.tsx");
  const topBar = read("src/components/merchant-studio/components/TopBar.tsx");
  const styles = read("src/components/merchant-studio/merchant-studio.css");

  assert.match(page, /MerchantStudioApp/);
  assert.match(app, /<DashboardOverview/);
  assert.match(app, /Preview data:/);
  assert.match(sidebar, /Back to Admin Dashboard/);
  assert.match(topBar, /email: string/);
  assert.doesNotMatch(topBar, /Folake Adeola|ops@spacimore\.com|Sign Out \(Demo\)/);
  assert.match(styles, /\.merchant-studio main\s*\{\s*min-width: 0;\s*overflow-x: hidden;/);
});

test("Merchant Studio charts and dashboard assets are registered in the admin app", () => {
  const packageJson = JSON.parse(read("package.json"));
  const mockData = read("src/components/merchant-studio/data/mockData.ts");

  assert.equal(typeof packageJson.dependencies.recharts, "string");
  assert.match(mockData, /\/assets\/images\/space_warehouse_medium_/);
  assert.ok(read("public/assets/images/space_warehouse_medium_1797677600752.jpg").length > 0);
});
