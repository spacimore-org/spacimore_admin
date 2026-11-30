import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/app/dashboard/page.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;

function setup({ count = 4, error = null } = {}) {
  const calls = [];
  const jsx = (type, props) => ({ type, props });
  const modules = {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "next/link": { default: "Link" },
    "@/lib/supabase/server": { createClient: async () => ({
      from: (table) => ({ select: async (columns, options) => {
        calls.push({ table, columns, options });
        return { count, error };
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
  assert.equal(calls[0].table, "admin_user_directory");
  assert.equal(calls[0].options.count, "exact");
  assert.ok(all.some((node) => node.props?.className === "metric-value" && node.props.children === "4"));
  assert.ok(all.some((node) => node.props?.className === "status-available" && node.props.children === "Available"));
  assert.equal(all.filter((node) => node.props?.className === "status-unavailable").length, 3);
  for (const href of ["/dashboard/users", "/dashboard/orders", "/dashboard/products"]) {
    assert.ok(all.some((node) => node.type === "Link" && node.props.href === href));
  }
});

test("failed or missing counts are not reported as zero or available", async () => {
  for (const config of [{ count: null, error: new Error("database unavailable") }, { count: null }]) {
    const { page, errors } = setup(config);
    const all = nodes(await page());
    assert.ok(all.some((node) => node.props?.className === "metric-note" && node.props.children === "User directory unavailable"));
    assert.equal(all.filter((node) => node.props?.className === "metric-value" && node.props.children === "—").length, 4);
    assert.equal(all.some((node) => node.props?.className === "status-available"), false);
    assert.equal(errors.length, config.error ? 1 : 0);
  }
});
