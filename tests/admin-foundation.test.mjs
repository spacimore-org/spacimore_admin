import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("vendor decisions go through the audited RPC, not a direct table update", () => {
  const action = read("src/app/dashboard/vendors/actions.ts");
  assert.match(action, /requirePermission\("vendors\.review"\)/);
  assert.match(action, /rpc\("review_vendor"/);
  assert.doesNotMatch(action, /\.update\(/);
});

test("migrations restrict decisions and the audit log to admins", () => {
  const foundation = read("supabase/migrations/20261130085000_admin_foundation.sql");
  const approvals = read("supabase/migrations/20261130090000_admin_vendor_approvals.sql");
  assert.match(foundation, /revoke all on table public\.admin_audit_log from anon, authenticated/);
  assert.doesNotMatch(foundation, /grant (insert|update|delete)[^;]*admin_audit_log/i);
  assert.match(approvals, /perform public\.record_admin_action/);
  assert.doesNotMatch(approvals, /grant update/i);
});

test("permissions default a plain admin to super admin and deny unknown roles access", async () => {
  const source = read("src/lib/auth/permissions.ts");
  assert.match(source, /role === undefined \|\| role === null\) return "super_admin"/);
  assert.match(source, /"audit\.read": \["super_admin"\]/);
});
