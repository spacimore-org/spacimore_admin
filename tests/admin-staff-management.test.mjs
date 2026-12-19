import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("staff actions authorize all mutations and use server-only invitation provisioning", () => {
  const actions = read("src/app/dashboard/(overview)/staff/actions.ts");
  const adminClient = read("src/lib/supabase/admin.ts");

  assert.equal((actions.match(/requirePermission\("staff\.manage"\)/g) ?? []).length, 4);
  assert.match(actions, /auth\.admin\.inviteUserByEmail/);
  assert.match(actions, /rpc\("admin_assign_staff_role"/);
  assert.match(actions, /rpc\("admin_suspend_staff"/);
  assert.match(actions, /rpc\("admin_reactivate_staff"/);
  assert.match(actions, /admin\.auth\.admin\.deleteUser/);
  assert.match(adminClient, /import "server-only"/);
  assert.match(adminClient, /process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(adminClient, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
});

test("staff screen reads staff and audit records through authorized server queries", () => {
  const page = read("src/app/dashboard/(overview)/staff/page.tsx");
  const navigation = read("src/components/sidebar-nav.tsx");
  const search = read("src/components/dashboard-search.tsx");

  assert.match(page, /requirePermission\("staff\.read"\)/);
  assert.match(page, /rpc\("admin_list_staff"/);
  assert.match(page, /\.eq\("entity_type", "staff"\)/);
  assert.match(page, /staffRoles\.map/);
  assert.match(navigation, /permission: "staff\.read"/);
  assert.match(search, /permission: "staff\.read"/);
});

test("workspace areas are gated in navigation and server layouts", () => {
  const permissions = read("src/lib/auth/permissions.ts");
  const management = read("src/lib/management-dashboards.ts");
  const layout = read("src/components/admin-dashboard-layout.tsx");
  const servicePage = read("src/app/dashboard/services/[service]/page.tsx");
  const navigation = read("src/components/sidebar-nav.tsx");

  for (const permission of [
    "staff.read",
    "staff.manage",
    "dashboard.ecommerce.read",
    "dashboard.artisans.read",
    "dashboard.storage.read",
    "dashboard.agents.read",
    "dashboard.spacekoin.read",
    "dashboard.rewards.read",
    "dashboard.communications.read",
    "dashboard.business.read",
    "dashboard.system_settings.read",
    "services.read",
  ]) {
    assert.ok(permissions.includes(`"${permission}"`), `Missing ${permission}`);
  }

  assert.match(management, /dashboard\.ecommerce\.read/);
  assert.match(management, /dashboard\.system_settings\.read/);
  assert.match(layout, /requirePermission\(managementAreaPermissions\[area\]\)/);
  assert.match(servicePage, /requirePermission\("services\.read"\)/);
  assert.match(navigation, /allowedPermissions\.includes\(item\.permission\)/);
});

test("invite callbacks accept invite and recovery token hashes", () => {
  const callback = read("src/app/auth/callback/route.ts");
  assert.match(callback, /type === "invite" \|\| type === "recovery"/);
  assert.match(callback, /verifyOtp\(\{ token_hash: tokenHash, type \}\)/);
});
