import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const source = read("src/lib/admin-search.ts");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const searchUtils = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("admin search normalizes whitespace and bounds the query", () => {
  assert.equal(searchUtils.normalizeAdminSearchQuery("  storage   listings  "), "storage listings");
  assert.equal(searchUtils.normalizeAdminSearchQuery(null), "");
  assert.equal(searchUtils.normalizeAdminSearchQuery("x".repeat(120)).length, 100);
});

test("admin search escapes LIKE wildcards and backslashes", () => {
  assert.equal(searchUtils.adminSearchPattern("100%_*\\ready"), "%100\\%\\_\\*\\\\ready%");
});

test("global record search checks permissions before returning Marketplace records", () => {
  const route = read("src/app/api/admin/search/route.ts");
  for (const permission of [
    "orders.read",
    "users.read",
    "vendors.read",
    "products.read",
    "shipments.read",
  ]) {
    assert.match(route, new RegExp(`hasPermission\\("${permission.replace(".", "\\.")}"\\)`));
  }
  assert.match(route, /if \(canReadOrders\)/);
  assert.match(route, /canReadUsers\s*\?/);
  assert.match(route, /canReadVendors\s*\?/);
  assert.match(route, /canReadProducts\s*\?/);
  assert.match(route, /canReadShipments\s*\?/);
  assert.match(route, /Cache-Control": "no-store"/);
});

test("list searches preserve current Marketplace status filters", () => {
  const vendors = read("src/app/dashboard/(marketplace)/vendors/page.tsx");
  const products = read("src/app/dashboard/(marketplace)/products/page.tsx");
  const platformProducts = read("src/app/dashboard/(marketplace)/products/platform/page.tsx");
  assert.match(vendors, /preservedParams=\{\{ status: activeFilter \}\}/);
  assert.match(vendors, /search \? `&q=\$\{encodeURIComponent\(search\)\}`/);
  assert.match(products, /preservedParams=\{\{ status: activeFilter \}\}/);
  assert.match(products, /if \(search\) query = query\.ilike\("name", adminSearchPattern\(search\)\)/);
  assert.match(platformProducts, /preservedParams=\{\{ status: activeFilter \}\}/);
  assert.match(platformProducts, /if \(search\) query = query\.ilike\("name", adminSearchPattern\(search\)\)/);
});
