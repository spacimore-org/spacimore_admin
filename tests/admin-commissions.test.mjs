import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { nairaToKobo, parseCommissionCalculation } from "../src/lib/admin-commissions.ts";
import { commissionPermissionsForRole } from "../src/lib/auth/authorization.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("naira amounts convert to safe integer kobo without floating-point rounding", () => {
  assert.equal(nairaToKobo("0"), 0);
  assert.equal(nairaToKobo("1"), 100);
  assert.equal(nairaToKobo("10.05"), 1005);
  assert.equal(nairaToKobo("90071992547409.91"), Number.MAX_SAFE_INTEGER);
  assert.equal(nairaToKobo("90071992547409.92"), null);
  assert.equal(nairaToKobo("-1"), null);
  assert.equal(nairaToKobo("1.001"), null);
  assert.equal(nairaToKobo("01.00"), null);
});

test("commission calculator parser accepts the RPC snapshot and rejects malformed results", () => {
  const result = {
    selected_rule_id: "46f92f35-4c27-4fed-9a7f-d8ff5be5d006",
    scope_type: "vendor",
    scope_id: "e750eb2b-320d-4cfc-85e6-b2f111d01781",
    rule_version: 2,
    commission_bps: 1250,
    gross_line_total_kobo: 10001,
    base_commission_kobo: 1250,
    commission_kobo: 1250,
    vendor_subtotal_kobo: 8751,
    minimum_commission_kobo: 0,
    maximum_commission_kobo: null,
    minimum_applied: false,
    maximum_applied: false,
    line_total_cap_applied: false,
  };
  assert.equal(parseCommissionCalculation(result)?.commissionKobo, 1250);
  assert.equal(parseCommissionCalculation({ ...result, commission_bps: 10001 }), null);
  assert.equal(parseCommissionCalculation({ ...result, scope_type: "default" }), null);
  assert.equal(parseCommissionCalculation(null), null);
});

test("commission route and mutation controls enforce current database authorization", () => {
  const page = read("src/app/dashboard/(overview)/finance/commissions/page.tsx");
  const actions = read("src/app/dashboard/(overview)/finance/commissions/actions.ts");
  const navigation = read("src/components/sidebar-nav.tsx");
  const tools = read("src/components/commission-management-tools.tsx");
  const permissions = read("src/lib/auth/permissions.ts");

  assert.match(page, /requirePermission\("commission_rules\.read"\)/);
  assert.match(page, /from\("commission_rules"\)/);
  assert.match(page, /from\("commission_rule_history"\)/);
  assert.match(page, /Rule listing is unavailable/);
  assert.match(page, /Rule history is unavailable/);
  assert.match(navigation, /label: "Commission Management".*permission: "commission_rules\.read"/);
  assert.match(actions, /requirePermission\("commission_rules\.read"\)/);
  assert.match(actions, /rpc\("admin_calculate_marketplace_commission"/);
  assert.match(actions, /requirePermission\("commission_rules\.manage"\)/);
  assert.match(actions, /rpc\("admin_deactivate_commission_rule"/);
  assert.doesNotMatch(actions, /\.from\("commission_rules"\)\s*\.\s*update/);
  for (const permission of ["commission_rules.read", "commission_rules.manage", "commission_reports.read"]) {
    assert.ok(permissions.includes(`"${permission}"`), `expected ${permission} in the central permission list`);
  }
  assert.match(tools, /Estimate only/);
});

test("commission permissions are limited to finance and super-admin roles", () => {
  assert.deepEqual(commissionPermissionsForRole("finance"), [
    "commission_rules.read",
    "commission_reports.read",
  ]);
  assert.deepEqual(commissionPermissionsForRole("super_admin"), [
    "commission_rules.read",
    "commission_rules.manage",
    "commission_reports.read",
  ]);
  for (const role of ["operations", "vendor_manager", "catalog_manager", "customer_support"]) {
    assert.deepEqual(commissionPermissionsForRole(role), []);
  }
  assert.deepEqual(commissionPermissionsForRole(null), []);
});

test("missing RPCs and unavailable rule-table reads produce explicit UI errors", () => {
  const actions = read("src/app/dashboard/(overview)/finance/commissions/actions.ts");
  const page = read("src/app/dashboard/(overview)/finance/commissions/page.tsx");
  assert.match(actions, /PGRST202.*42883/);
  assert.match(actions, /commission calculator is unavailable/i);
  assert.match(actions, /rule deactivation is unavailable/i);
  assert.match(page, /does not grant this app read access/);
});
