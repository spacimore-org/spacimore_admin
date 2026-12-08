import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/admin-products.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const products = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function productForm({ intent = "draft", price = "18500.50", categoryId = "" } = {}) {
  const form = new FormData();
  form.set("name", "Woven basket");
  form.set("description", "Handmade");
  form.set("price", price);
  form.set("stock", "4");
  form.set("categoryId", categoryId);
  form.set("intent", intent);
  return form;
}

test("admin product form parses naira, category, stock, and review intent safely", () => {
  const categoryId = "d4a0f7c3-29ca-4b79-a403-8a5d8701a981";
  const parsed = products.parseAdminProductForm(productForm({ intent: "submit", categoryId }));
  assert.deepEqual(parsed, {
    input: {
      name: "Woven basket",
      description: "Handmade",
      priceKobo: 1_850_050,
      stockQuantity: 4,
      categoryId,
      submitForReview: true,
    },
  });
  assert.deepEqual(products.parseAdminProductForm(productForm({ intent: "publish" })), {
    error: "Choose whether to save a draft or submit for review.",
  });
  assert.match(products.parseAdminProductForm(productForm({ price: "0" })).error, /valid price/);
  assert.match(products.parseAdminProductForm(productForm({ categoryId: "bad" })).error, /valid category/);
});

test("product images require supported file signatures and enforce the three-image limit", () => {
  assert.deepEqual(products.detectProductImageKind(Uint8Array.from([0xff, 0xd8, 0xff, 0x00])), {
    mime: "image/jpeg",
    extension: "jpg",
  });
  assert.deepEqual(products.detectProductImageKind(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), {
    mime: "image/png",
    extension: "png",
  });
  assert.equal(products.detectProductImageKind(Uint8Array.from([1, 2, 3, 4])), null);

  const form = new FormData();
  for (let index = 0; index < 4; index += 1) {
    form.append("images", new File([new Uint8Array([0x01])], `image-${index}.jpg`));
  }
  assert.deepEqual(products.getProductImageFiles(form), { error: "Add at most 3 images." });

  const oversized = new FormData();
  oversized.append("images", new File([new Uint8Array(1_363_149)], "large.png"));
  assert.deepEqual(products.getProductImageFiles(oversized), {
    error: "Each image must be 1.3 MB or smaller.",
  });
});

test("selected product image ids are unique and valid UUIDs", () => {
  const form = new FormData();
  form.append("removeImageIds", "d4a0f7c3-29ca-4b79-a403-8a5d8701a981");
  assert.deepEqual(products.getProductImageRemovalIds(form), {
    ids: ["d4a0f7c3-29ca-4b79-a403-8a5d8701a981"],
  });

  form.append("removeImageIds", "d4a0f7c3-29ca-4b79-a403-8a5d8701a981");
  assert.deepEqual(products.getProductImageRemovalIds(form), {
    error: "A product image was selected more than once.",
  });
});
