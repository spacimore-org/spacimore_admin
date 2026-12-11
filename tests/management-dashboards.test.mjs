import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("ecommerce and artisan management have independent dashboards and requested sections", () => {
  const config = read("src/lib/management-dashboards.ts");
  const sidebar = read("src/components/sidebar-nav.tsx");
  const component = read("src/components/management-dashboard.tsx");

  for (const [area, url, labels] of [
    ["ecommerce", "/dashboard/ecommerce-management", [
      "Overview",
      "Orders Management",
      "Products Management",
      "Categories Management",
      "Customers Management",
      "Invoices & Payments",
      "Refunds & Disputes",
      "Shopping Cart Monitoring",
      "Promotions & Discounts",
    ]],
    ["artisans", "/dashboard/artisan-management", [
      "Overview",
      "Artisans Management",
      "Artisan Applications",
      "Artisans Verifications",
      "Artisan Directory",
      "Artisan Services",
      "Bookings & Appointments",
      "Reviews & Ratings",
      "Artisans Payments",
    ]],
    ["storage", "/dashboard/storage-space-management", [
      "Overview",
      "Storage Listings",
      "Storage Applications",
      "Space Availability",
      "Reservations & Bookings",
      "Storage Providers",
      "Occupancy Monitoring",
      "Storage Payments",
    ]],
    ["agents", "/dashboard/agent-management", [
      "Overview",
      "Agent Applications",
      "Agent Verifications",
      "Agents Directory",
      "Agent Activities",
      "Agent Commissions",
      "Agents Payouts",
    ]],
    ["spacekoin", "/dashboard/spacekoin-management", [
      "SpaceKoin Overview",
      "SpaceKoin Users",
      "SpaceKoin Services",
      "Transactions",
      "Performance Monitoring",
    ]],
    ["rewards", "/dashboard/rewards-management", [
      "Rewards Overview",
      "Rewards Points",
      "Loyalty Programmes",
      "Referrals Management",
      "Reward Redemptions",
      "Rewards Transactions",
    ]],
  ]) {
    assert.ok(config.includes(`${area}: {`));
    assert.ok(config.includes(`${area}: "${url}"`));
    for (const label of labels) assert.ok(config.includes(`label: "${label}"`), `${area} should include ${label}`);
    assert.ok(sidebar.includes(`managementDashboards.${area}.sections.map`));
    const segment = {
      ecommerce: "ecommerce-management",
      artisans: "artisan-management",
      storage: "storage-space-management",
      agents: "agent-management",
      spacekoin: "spacekoin-management",
      rewards: "rewards-management",
    }[area];
    const layout = read(`src/app/dashboard/${segment}/layout.tsx`);
    const layoutArea = area === "artisans" ? "artisans" : area;
    assert.ok(layout.includes(`area="${layoutArea}"`));
  }

  assert.match(component, /not connected to Marketplace or live data/);
  assert.match(component, /is UI-only and is not connected to Marketplace data/);
  assert.doesNotMatch(component, /createClient|hasPermission|Marketplace\/(?:orders|vendors|products)/);
});

test("system overview links the UI-only modules to their own workspaces", () => {
  const overview = read("src/app/dashboard/(overview)/page.tsx");

  assert.match(overview, /label: "Ecommerce"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/ecommerce-management"/);
  assert.match(overview, /label: "Artisans"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/artisan-management"/);
  assert.match(overview, /label: "Storage Space"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/storage-space-management"/);
  assert.match(overview, /label: "Agents"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/agent-management"/);
  assert.match(overview, /label: "Spacekoins"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/spacekoin-management"/);
  assert.match(overview, /label: "Reward Systems"[\s\S]*state: "not-connected"[\s\S]*href: "\/dashboard\/rewards-management"/);
});
