import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const source = read("src/lib/auth/authorization.ts");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const authorization = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const { getActiveStaffRole, parsePermissionList, permissionGranted, staffRoles } = authorization;

test("bulk permission results accept only known permission names", () => {
  const allowed = ["orders.read", "products.read"];
  assert.deepEqual(parsePermissionList(["orders.read", "products.read"], allowed), allowed);
  assert.deepEqual(parsePermissionList(["orders.read", "orders.read"], allowed), ["orders.read"]);
  assert.equal(parsePermissionList(["staff.manage"], allowed), null);
  assert.equal(parsePermissionList(null, allowed), null);
});

test("active staff role RPC accepts each supported database role", async () => {
  assert.deepEqual(staffRoles, [
    "super_admin",
    "operations",
    "finance",
    "vendor_manager",
    "catalog_manager",
    "customer_support",
    "moderator",
    "support",
  ]);

  for (const role of staffRoles) {
    let called = false;
    const result = await getActiveStaffRole(async () => {
      called = true;
      return { data: role, error: null };
    });
    assert.equal(called, true);
    assert.equal(result, role);
  }
});

test("unknown, null, suspended, and failed staff-role results are denied", async (t) => {
  t.mock.method(console, "error", () => {});

  for (const data of ["admin", "unknown_role", null]) {
    assert.equal(
      await getActiveStaffRole(async () => ({ data, error: null })),
      null,
    );
  }

  assert.equal(
    await getActiveStaffRole(async () => ({ data: "super_admin", error: new Error("RPC failed") })),
    null,
  );
  assert.equal(await getActiveStaffRole(async () => { throw new Error("RPC rejected"); }), null);
});

test("permission RPC grants only on successful boolean true", async (t) => {
  t.mock.method(console, "error", () => {});

  assert.equal(await permissionGranted(async () => ({ data: true, error: null })), true);
  assert.equal(await permissionGranted(async () => ({ data: false, error: null })), false);
  assert.equal(await permissionGranted(async () => ({ data: "true", error: null })), false);
  assert.equal(
    await permissionGranted(async () => ({ data: true, error: new Error("RPC failed") })),
    false,
  );
  assert.equal(await permissionGranted(async () => { throw new Error("RPC rejected"); }), false);
});

test("auth guards redirect unauthenticated users and use only authorization RPCs", () => {
  const permissions = read("src/lib/auth/permissions.ts");
  const dashboardLayout = read("src/components/admin-dashboard-layout.tsx");
  const requireAdmin = read("src/lib/auth/require-admin.ts");
  const actions = read("src/app/actions.ts");
  const passwordPage = read("src/app/update-password/page.tsx");

  assert.match(permissions, /if \(!data\.user\) redirect\("\/login"\)/);
  assert.match(permissions, /if \(!\(await hasPermission\(permission\)\)\) redirect\("\/access-denied"\)/);
  assert.match(requireAdmin, /if \(!data\.user\) \{\s*redirect\("\/login"\)/);
  assert.match(requireAdmin, /rpc\("admin_get_current_staff_role"\)/);
  assert.match(requireAdmin, /if \(!role\) redirect\("\/access-denied"\)/);
  assert.match(permissions, /rpc\("admin_get_permissions"\)/);
  assert.match(permissions, /loadGrantedPermissions = cache\(/);
  assert.match(dashboardLayout, /getGrantedPermissions\(\)/);
  assert.doesNotMatch(dashboardLayout, /permissionNames\.map/);

  for (const source of [permissions, requireAdmin, actions, passwordPage]) {
    assert.doesNotMatch(source, /app_metadata\.(?:role|admin_role)/);
  }
  assert.match(actions, /signInWithPassword[\s\S]*hasActiveStaffRole\(supabase\)/);
  assert.match(actions, /verifyOtp[\s\S]*hasActiveStaffRole\(supabase\)/);
  assert.match(actions, /updateUser\(\{ password \}\)/);
});
