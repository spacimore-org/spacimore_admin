import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/app/dashboard/page.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;

function setup({
  count = 4,
  error = null,
  canReadUsers = true,
  orderCount = 7,
  ordersError = null,
  canReadOrders = true,
} = {}) {
  const calls = [];
  const jsx = (type, props) => ({ type, props });
  const modules = {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "next/link": { default: "Link" },
    "@/lib/auth/permissions": {
      can: (_user, permission) => permission === "users.read" ? canReadUsers : permission === "orders.read" && canReadOrders,
    },
    "@/lib/auth/require-admin": { requireAdmin: async () => ({ app_metadata: {} }) },
    "@/lib/supabase/server": { createClient: async () => ({
      from: (table) => ({ select: async (columns, options) => {
        calls.push({ table, columns, options });
        return { count: table === "orders" ? orderCount : count, error: table === "orders" ? ordersError : error };
      } }),
    }) },
  };
  const exports = {};
  const errors = [];
  vm.runInNewContext(compiled, { exports, console: { error: (...args) => errors.push(args) }, require: (name) => {
    if (!(name in modules)) throw new Error(`Unexpected import: ${name}`);
    return modules[name];
  } });
  return { page: exports.default, calls, errors };
}

function nodes(node) {
  if (!node || typeof node !== "object") return [];
  const children = node.props?.children;
  return [node, ...(Array.isArray(children) ? children.flatMap(nodes) : nodes(children))];
}

test("overview displays the actual registered account count and truthful unconnected states", async () => {
  const { page, calls } = setup({ count: 4 });
  const all = nodes(await page());
  assert.ok(calls.some((call) => call.table === "admin_user_directory" && call.options.count === "exact"));
  assert.ok(calls.some((call) => call.table === "orders" && call.options.count === "exact"));
  assert.ok(all.some((node) => node.props?.className === "metric-value" && node.props.children === "4"));
  assert.ok(all.some((node) => node.props?.className === "metric-value" && node.props.children === "7"));
  assert.ok(all.some((node) => node.props?.className === "status-available" && node.props.children === "Available"));
  assert.equal(all.filter((node) => node.props?.className === "status-unavailable").length, 2);
  for (const href of ["/dashboard/users", "/dashboard/orders", "/dashboard/products"]) {
    assert.ok(all.some((node) => node.type === "Link" && node.props.href === href));
  }
});

test("staff without user-directory permission do not query or link to account data", async () => {
  const { page, calls, errors } = setup({ canReadUsers: false });
  const all = nodes(await page());
  assert.equal(calls.some((call) => call.table === "admin_user_directory"), false);
  assert.equal(calls.some((call) => call.table === "orders"), true);
  assert.ok(all.some((node) => node.props?.className === "metric-note" && node.props.children === "Restricted to support and administrators"));
  assert.equal(all.some((node) => node.type === "Link" && node.props.href === "/dashboard/users"), false);
  assert.equal(errors.length, 0);
});

test("failed or missing counts are not reported as zero or available", async () => {
  for (const config of [{ count: null, error: new Error("database unavailable") }, { count: null }]) {
    const { page, errors } = setup(config);
    const all = nodes(await page());
    assert.ok(all.some((node) => node.props?.className === "metric-note" && node.props.children === "User directory unavailable"));
    assert.equal(all.filter((node) => node.props?.className === "metric-value" && node.props.children === "—").length, 3);
    assert.equal(all.filter((node) => node.props?.className === "status-unavailable").length, 3);
    assert.equal(errors.length, config.error ? 1 : 0);
  }
});
