import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("staff order detail supports request review and records only confirmed Paystack refunds", () => {
  const page = read("src/app/dashboard/(marketplace)/orders/[id]/page.tsx");
  const actions = read("src/app/dashboard/(marketplace)/orders/actions.ts");
  const readme = read("README.md");

  assert.match(page, /admin_get_customer_order_requests/);
  assert.match(page, /Approve request/);
  assert.match(page, /Mark returned items received/);
  assert.match(page, /Record refund issued/);
  assert.match(page, /Process this refund manually in Paystack first/);
  assert.match(actions, /requirePermission\("orders\.requests\.review"\)/);
  assert.match(actions, /requirePermission\("orders\.returns\.receive"\)/);
  assert.match(actions, /requirePermission\("orders\.refunds\.record"\)/);
  assert.match(page, /canReviewRequests/);
  assert.match(page, /canReceiveReturns/);
  assert.match(page, /canRecordRefunds/);
  assert.match(actions, /admin_update_customer_order_request/);
  assert.match(actions, /SPACIMORE_WEB_URL/);
  assert.match(readme, /process them manually in Paystack first/i);
});
