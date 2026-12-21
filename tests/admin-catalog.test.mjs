import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("vendor review and SpaciMore product management use separate permission-gated RPCs", () => {
  const products = read("src/app/dashboard/(marketplace)/products/actions.ts");
  const categories = read("src/app/dashboard/(marketplace)/categories/actions.ts");
  assert.match(products, /requirePermission\("products\.review"\)/);
  assert.match(products, /rpc\("review_product"/);
  assert.match(products, /requireCatalogManagement\(\)/);
  assert.match(products, /requireSuperAdmin\(\)/);
  assert.match(products, /rpc\("admin_create_platform_product"/);
  assert.match(products, /rpc\("admin_update_platform_product"/);
  assert.match(products, /rpc\("admin_remove_platform_product"/);
  assert.match(products, /rpc\("admin_restore_platform_product"/);
  assert.match(products, /rpc\("admin_set_platform_store"/);
  assert.match(categories, /requirePermission\("categories\.manage"\)/);
  assert.match(categories, /rpc\("save_category"/);
  assert.doesNotMatch(products + categories, /\.from\("products"\)\.(update|insert|delete)\(/);
});

test("pending vendor products expose full review details and vendor-visible rejection feedback", () => {
  const actions = read("src/app/dashboard/(marketplace)/products/actions.ts");
  const page = read("src/app/dashboard/(marketplace)/products/page.tsx");
  const form = read("src/components/product-review-form.tsx");
  assert.match(actions, /p_note: decision === "rejected" \? note : null/);
  assert.match(page, /\.select\("id, name, description, price_kobo, stock_quantity, color_options, size_options/);
  assert.match(page, /unit_weight_kg, unit_length_cm, unit_width_cm, unit_height_cm/);
  assert.match(form, /\.showModal\(\)/);
  assert.match(form, /aria-labelledby=\{`product-review-title-\$\{product\.id\}`\}/);
  assert.match(form, /Rejection reason <span>\(required to reject; visible to the vendor\)<\/span>/);
  assert.match(form, /name="note"/);
  assert.match(form, /name="decision" type="submit" value="rejected"/);
});

test("vendor submissions stay approval-gated and platform products publish independently", () => {
  const marketplace = read("../spacimore_web/supabase/migrations/20261130100000_catalog_foundation.sql");
  const admin = read("supabase/migrations/20261130110000_admin_catalog.sql");
  const productManagement = read("supabase/migrations/20261208123700_spacimore_official_store_products.sql");
  assert.match(marketplace, /status in \('draft', 'pending'\)/);
  assert.doesNotMatch(marketplace, /with check \([^;]*status = 'live'/);
  assert.match(admin, /only pending products can be reviewed/);
  assert.match(admin, /perform public\.record_admin_action/);
  assert.match(productManagement, /admin_has_role\('super_admin', 'catalog_manager'\)/);
  assert.match(productManagement, /admin_record_platform_product_change/);
  assert.match(productManagement, /lower\(btrim\(coalesce\(v\.store_name, ''\)\)\) = 'spacimore official store'/);
  assert.match(productManagement, /not exists \(\s*select 1 from public\.products as p where p\.vendor_id = v\.user_id\s*\)/);
  assert.match(productManagement, /status\s*\n\s*\)\s*\n\s*values[\s\S]*?'live'/);
  assert.match(productManagement, /where p\.id = p_product_id and p\.vendor_id = store_id/);
  assert.match(productManagement, /and not v\.is_platform_store/);
  assert.match(productManagement, /v\.is_platform_store/);
});
