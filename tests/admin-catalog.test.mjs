import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("product and category changes go through audited RPCs behind permissions", () => {
  const products = read("src/app/dashboard/(marketplace)/products/actions.ts");
  const categories = read("src/app/dashboard/(marketplace)/categories/actions.ts");
  assert.match(products, /requirePermission\("products\.review"\)/);
  assert.match(products, /rpc\("review_product"/);
  assert.match(products, /requireSuperAdmin\(\)/);
  assert.match(products, /rpc\("admin_create_product"/);
  assert.match(products, /rpc\("admin_update_product"/);
  assert.match(products, /rpc\("admin_remove_product"/);
  assert.match(categories, /requirePermission\("categories\.manage"\)/);
  assert.match(categories, /rpc\("save_category"/);
  assert.doesNotMatch(products + categories, /\.from\("products"\)\.(update|insert|delete)\(/);
});

test("catalog migration keeps going live an admin-only decision", () => {
  const marketplace = read("../spacimore_web/supabase/migrations/20261130100000_catalog_foundation.sql");
  const admin = read("supabase/migrations/20261130110000_admin_catalog.sql");
  const productManagement = read("supabase/migrations/20261204100000_super_admin_product_management.sql");
  assert.match(marketplace, /status in \('draft', 'pending'\)/);
  assert.doesNotMatch(marketplace, /with check \([^;]*status = 'live'/);
  assert.match(admin, /only pending products can be reviewed/);
  assert.match(admin, /perform public\.record_admin_action/);
  assert.match(productManagement, /admin_has_role\('super_admin'\)/);
  assert.match(productManagement, /admin_record_product_change/);
  assert.match(productManagement, /not exists \(select 1 from public\.order_items where product_id = p_product_id\)/);
  assert.match(productManagement, /set status = 'archived'/);
});
