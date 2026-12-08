"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { requireSuperAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import {
  detectProductImageKind,
  getProductImageFiles,
  getProductImageRemovalIds,
  isUuid,
  maxProductImages,
  parseAdminProductForm,
  type ProductImageKind,
} from "@/lib/admin-products";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ProductReviewState = { error?: string; done?: string };
export type AdminProductState = { error?: string; done?: string; nonce?: number };

type ValidatedImage = { bytes: Uint8Array; kind: ProductImageKind };
type ProductRemovalResult = { disposition: "archived" | "deleted"; storage_paths: string[] };

async function validateAdminImages(formData: FormData): Promise<{ images: ValidatedImage[] } | { error: string }> {
  const files = getProductImageFiles(formData);
  if ("error" in files) return files;

  const images: ValidatedImage[] = [];
  for (const file of files.files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = detectProductImageKind(bytes);
    if (!kind) return { error: "Images must be JPG, PNG or WebP files." };
    images.push({ bytes, kind });
  }
  return { images };
}

async function uploadAdminProductImages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  vendorId: string,
  productId: string,
  startPosition: number,
  images: ValidatedImage[],
) {
  const errors: string[] = [];
  for (const [index, image] of images.entries()) {
    const path = `${vendorId}/${productId}/${crypto.randomUUID()}.${image.kind.extension}`;
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, image.bytes, { contentType: image.kind.mime, upsert: false });
    if (uploadError) {
      errors.push(uploadError.message);
      continue;
    }

    const { error: rowError } = await supabase
      .from("product_images")
      .insert({ product_id: productId, storage_path: path, position: startPosition + index });
    if (rowError) {
      const { error: cleanupError } = await supabase.storage.from("product-images").remove([path]);
      errors.push(cleanupError
        ? `${rowError.message}; image cleanup failed: ${cleanupError.message}`
        : rowError.message);
    }
  }
  return { errors };
}

function revalidateProductPages(productId?: string) {
  revalidatePath("/dashboard/marketplace");
  revalidatePath("/dashboard/products");
  if (productId) revalidatePath(`/dashboard/products/${productId}/edit`);
}

function productRpcError(error: { code?: string }) {
  if (error.code === "42501") return "You do not have permission to manage products.";
  if (error.code === "23503") return "The selected vendor or category is no longer available.";
  if (error.code === "P0002") return "This product no longer exists.";
  if (error.code === "22023") return "This product cannot be changed in its current state.";
  return "The product could not be saved. Check that the product-management migration is applied.";
}

function isProductRemovalResult(value: unknown): value is ProductRemovalResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return (result.disposition === "archived" || result.disposition === "deleted")
    && Array.isArray(result.storage_paths)
    && result.storage_paths.every((path) => typeof path === "string");
}

export async function reviewProductAction(
  _previousState: ProductReviewState,
  formData: FormData,
): Promise<ProductReviewState> {
  await requirePermission("products.review");

  const productId = formData.get("productId");
  const decision = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  if (typeof productId !== "string" || !uuidPattern.test(productId)) {
    return { error: "This product could not be identified." };
  }
  if (decision !== "live" && decision !== "rejected") {
    return { error: "Choose approve or reject." };
  }
  if (decision === "rejected" && !note) {
    return { error: "Enter a reason before rejecting this product." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_product", {
    p_product_id: productId,
    p_decision: decision,
    p_note: note || null,
  });

  if (error) {
    if (error.code === "42501") return { error: "You do not have permission to review products." };
    if (error.code === "22023") return { error: "Only pending products can be reviewed." };
    return { error: "The decision could not be saved. Check that the catalog migrations are applied." };
  }

  revalidatePath("/dashboard/products");
  return { done: decision === "live" ? "Approved and live." : "Rejected." };
}

export async function createAdminProductAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireSuperAdmin();
  const vendorId = formData.get("vendorId");
  if (typeof vendorId !== "string" || !isUuid(vendorId)) {
    return { error: "Choose a valid approved vendor." };
  }
  const parsed = parseAdminProductForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const validatedImages = await validateAdminImages(formData);
  if ("error" in validatedImages) return { error: validatedImages.error };

  const supabase = await createClient();
  const { input } = parsed;
  const { data: productId, error } = await supabase.rpc("admin_create_product", {
    p_vendor_id: vendorId,
    p_category_id: input.categoryId,
    p_name: input.name,
    p_description: input.description,
    p_price_kobo: input.priceKobo,
    p_stock_quantity: input.stockQuantity,
    p_submit_for_review: input.submitForReview,
  });
  if (error || typeof productId !== "string" || !uuidPattern.test(productId)) {
    console.error("Unable to create an admin-managed product.", error);
    return { error: error ? productRpcError(error) : "The product could not be saved. Please try again." };
  }

  const imageResult = await uploadAdminProductImages(
    supabase,
    vendorId,
    productId,
    0,
    validatedImages.images,
  );
  revalidateProductPages(productId);
  if (imageResult.errors.length) {
    console.error("Some product images could not be uploaded.", imageResult.errors);
    return { error: `Product saved, but ${imageResult.errors.length} image${imageResult.errors.length === 1 ? "" : "s"} could not be uploaded.` };
  }
  return {
    done: input.submitForReview ? "Product submitted for review." : "Product saved as a draft.",
    nonce: (previousState.nonce ?? 0) + 1,
  };
}

export async function updateAdminProductAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireSuperAdmin();
  const productId = formData.get("productId");
  if (typeof productId !== "string" || !isUuid(productId)) {
    return { error: "This product could not be identified." };
  }
  const parsed = parseAdminProductForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const validatedImages = await validateAdminImages(formData);
  if ("error" in validatedImages) return { error: validatedImages.error };
  const removals = getProductImageRemovalIds(formData);
  if ("error" in removals) return { error: removals.error };

  const supabase = await createClient();
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, vendor_id, status")
    .eq("id", productId)
    .maybeSingle();
  if (productError) {
    console.error("Unable to load a product for admin editing.", productError);
    return { error: "The product could not be loaded. Please try again." };
  }
  if (!product) return { error: "This product no longer exists." };

  const { data: existingImages, error: imagesError } = await supabase
    .from("product_images")
    .select("id, storage_path, position")
    .eq("product_id", productId)
    .order("position", { ascending: true });
  if (imagesError) {
    console.error("Unable to load product images for admin editing.", imagesError);
    return { error: "Product images could not be loaded. Please try again." };
  }
  const currentImages = existingImages ?? [];
  const imagesToRemove = currentImages.filter(({ id }) => removals.ids.includes(id));
  if (imagesToRemove.length !== removals.ids.length) {
    return { error: "One of the selected images does not belong to this product." };
  }
  const remainingImageCount = currentImages.length - imagesToRemove.length;
  if (remainingImageCount + validatedImages.images.length > maxProductImages) {
    return { error: `A product can have at most ${maxProductImages} images. Remove an existing image or select fewer new images.` };
  }

  const { input } = parsed;
  const { error: updateError } = await supabase.rpc("admin_update_product", {
    p_product_id: productId,
    p_category_id: input.categoryId,
    p_name: input.name,
    p_description: input.description,
    p_price_kobo: input.priceKobo,
    p_stock_quantity: input.stockQuantity,
    p_submit_for_review: input.submitForReview,
  });
  if (updateError) {
    console.error("Unable to update an admin-managed product.", updateError);
    return { error: productRpcError(updateError) };
  }

  if (imagesToRemove.length) {
    const { data: deletedImages, error: deleteRowsError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", productId)
      .in("id", removals.ids)
      .select("id");
    if (deleteRowsError || deletedImages?.length !== removals.ids.length) {
      console.error("Unable to remove selected product image records.", deleteRowsError);
      revalidateProductPages(productId);
      return { error: "Product details were saved, but selected images could not be removed." };
    }
    const { error: storageDeleteError } = await supabase.storage
      .from("product-images")
      .remove(imagesToRemove.map(({ storage_path }) => storage_path));
    if (storageDeleteError) {
      console.error("Unable to remove product image files.", storageDeleteError);
      revalidateProductPages(productId);
      return { error: "Product details were saved, but some old image files could not be cleaned up." };
    }
  }

  const imageResult = await uploadAdminProductImages(
    supabase,
    product.vendor_id,
    productId,
    currentImages.length,
    validatedImages.images,
  );
  revalidateProductPages(productId);
  if (imageResult.errors.length) {
    console.error("Some product images could not be uploaded.", imageResult.errors);
    return { error: `Product details saved, but ${imageResult.errors.length} image${imageResult.errors.length === 1 ? "" : "s"} could not be uploaded.` };
  }
  return {
    done: product.status === "live" || product.status === "pending" || input.submitForReview
      ? "Product updated and submitted for review."
      : "Product updated as a draft.",
    nonce: (previousState.nonce ?? 0) + 1,
  };
}

export async function changeAdminProductStatusAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireSuperAdmin();
  const productId = formData.get("productId");
  const intent = formData.get("intent");
  if (typeof productId !== "string" || !isUuid(productId)) {
    return { error: "This product could not be identified." };
  }
  if (intent !== "remove" && intent !== "restore") {
    return { error: "Choose a valid product action." };
  }

  const supabase = await createClient();
  if (intent === "restore") {
    const { error } = await supabase.rpc("admin_restore_product", { p_product_id: productId });
    if (error) {
      console.error("Unable to restore an admin-managed product.", error);
      return { error: productRpcError(error) };
    }
    revalidateProductPages(productId);
    return { done: "Product restored as a draft.", nonce: (previousState.nonce ?? 0) + 1 };
  }

  const { data, error } = await supabase.rpc("admin_remove_product", { p_product_id: productId });
  if (error || !isProductRemovalResult(data)) {
    console.error("Unable to remove an admin-managed product.", error);
    return { error: error ? productRpcError(error) : "The product removal result was invalid. Please refresh and try again." };
  }

  if (data.storage_paths.length) {
    const { error: storageError } = await supabase.storage.from("product-images").remove(data.storage_paths);
    if (storageError) {
      console.error("Product was removed from the catalog, but image cleanup failed.", storageError);
      revalidateProductPages(productId);
      return { error: "Product removed from the catalog, but some image files could not be cleaned up." };
    }
  }

  revalidateProductPages(productId);
  return {
    done: data.disposition === "deleted" ? "Unpublished product permanently removed." : "Product archived.",
    nonce: (previousState.nonce ?? 0) + 1,
  };
}
