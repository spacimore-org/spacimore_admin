import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(
  new URL("../src/app/dashboard/(overview)/notifications/page.tsx", import.meta.url),
  "utf8",
);
const actions = readFileSync(
  new URL("../src/app/dashboard/(overview)/notifications/actions.ts", import.meta.url),
  "utf8",
);

test("the admin notification center requires an admin session and loads only that recipient's feed", () => {
  assert.match(page, /requireAdmin\(\)/);
  assert.match(page, /getAdminNotifications\(supabase, user\.id\)/);
  assert.match(actions, /requireAdmin\(\)/);
  assert.match(actions, /\.eq\("recipient_id", user\.id\)/);
});

test("admin notification actions validate internal destinations and only change read state", () => {
  assert.match(actions, /notification\.href\.startsWith\("\/"\)/);
  assert.match(actions, /notification\.href\.startsWith\("\/\/"\)/);
  assert.match(actions, /\.update\(\{ read_at: new Date\(\)\.toISOString\(\) \}\)/);
});
