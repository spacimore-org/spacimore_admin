"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { requireCatalogManagement, requireSuperAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { loadPlatformStore } from "@/lib/platform-store";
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
  storeId: string,
  productId: string,
  startPosition: number,
  images: ValidatedImage[],
) {
  const errors: string[] = [];
  for (const [index, image] of images.entries()) {
    const path = `${storeId}/${productId}/${crypto.randomUUID()}.${image.kind.extension}`;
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
  revalidatePath("/dashboard/products/platform");
  if (productId) revalidatePath(`/dashboard/products/${productId}/edit`);
}

function productRpcError(error: { code?: string }) {
  if (error.code === "42501") return "You do not have permission to manage SpaciMore products.";
  if (error.code === "23503") return "The selected category or SpaciMore Official Store is no longer available.";
  if (error.code === "P0002") return "SpaciMore Official Store or this product is not available.";
  if (error.code === "22023") return "This product cannot be changed in its current state.";
  return "The product could not be saved. Check that the official-store migration is applied.";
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
    p_note: decision === "rejected" ? note : null,
  });

  if (error) {
    if (error.code === "42501") return { error: "You do not have permission to review products." };
    if (error.code === "22023") return { error: "Only pending vendor products can be reviewed." };
    return { error: "The decision could not be saved. Check that the catalog migrations are applied." };
  }

  revalidatePath("/dashboard/products");
  return { done: decision === "live" ? "Approved and live." : "Rejected." };
}

export async function createAdminProductAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireCatalogManagement();
  const parsed = parseAdminProductForm(formData);
  if ("error" in parsed) return { error: parsed.error };
  const validatedImages = await validateAdminImages(formData);
  if ("error" in validatedImages) return { error: validatedImages.error };

  const supabase = await createClient();
  const { store, error: storeError } = await loadPlatformStore(supabase);
  if (storeError) {
    console.error("Unable to load SpaciMore Official Store for product creation.", storeError);
    return { error: "SpaciMore Official Store could not be loaded. Refresh and try again." };
  }
  if (!store) return { error: "A super admin must configure SpaciMore Official Store before adding products." };

  const { input } = parsed;
  const { data: productId, error } = await supabase.rpc("admin_create_platform_product", {
    p_category_id: input.categoryId,
    p_name: input.name,
    p_description: input.description,
    p_price_kobo: input.priceKobo,
    p_stock_quantity: input.stockQuantity,
  });
  if (error || typeof productId !== "string" || !uuidPattern.test(productId)) {
    console.error("Unable to create a SpaciMore Official Store product.", error);
    return { error: error ? productRpcError(error) : "The product could not be saved. Please try again." };
  }

  const imageResult = await uploadAdminProductImages(
    supabase,
    store.user_id,
    productId,
    0,
    validatedImages.images,
  );
  revalidateProductPages(productId);
  if (imageResult.errors.length) {
    console.error("Some official-store product images could not be uploaded.", imageResult.errors);
    return { error: `Product published, but ${imageResult.errors.length} image${imageResult.errors.length === 1 ? "" : "s"} could not be uploaded.` };
  }
  return {
    done: "Product published directly to the Marketplace.",
    nonce: (previousState.nonce ?? 0) + 1,
  };
}

export async function updateAdminProductAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireCatalogManagement();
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
  const { store, error: storeError } = await loadPlatformStore(supabase);
  if (storeError) {
    console.error("Unable to load SpaciMore Official Store for product editing.", storeError);
    return { error: "SpaciMore Official Store could not be loaded. Refresh and try again." };
  }
  if (!store) return { error: "SpaciMore Official Store is not configured." };

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, vendor_id, status")
    .eq("id", productId)
    .eq("vendor_id", store.user_id)
    .maybeSingle();
  if (productError) {
    console.error("Unable to load a SpaciMore product for editing.", productError);
    return { error: "The product could not be loaded. Please try again." };
  }
  if (!product) return { error: "This SpaciMore product no longer exists." };

  const { data: existingImages, error: imagesError } = await supabase
    .from("product_images")
    .select("id, storage_path, position")
    .eq("product_id", productId)
    .order("position", { ascending: true });
  if (imagesError) {
    console.error("Unable to load product images for official-store editing.", imagesError);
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
  const { error: updateError } = await supabase.rpc("admin_update_platform_product", {
    p_product_id: productId,
    p_category_id: input.categoryId,
    p_name: input.name,
    p_description: input.description,
    p_price_kobo: input.priceKobo,
    p_stock_quantity: input.stockQuantity,
  });
  if (updateError) {
    console.error("Unable to update a SpaciMore Official Store product.", updateError);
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
      console.error("Unable to remove selected official-store product image records.", deleteRowsError);
      revalidateProductPages(productId);
      return { error: "Product details were saved, but selected images could not be removed." };
    }
    const { error: storageDeleteError } = await supabase.storage
      .from("product-images")
      .remove(imagesToRemove.map(({ storage_path }) => storage_path));
    if (storageDeleteError) {
      console.error("Unable to remove official-store product image files.", storageDeleteError);
      revalidateProductPages(productId);
      return { error: "Product details were saved, but some old image files could not be cleaned up." };
    }
  }

  const imageResult = await uploadAdminProductImages(
    supabase,
    store.user_id,
    productId,
    currentImages.length,
    validatedImages.images,
  );
  revalidateProductPages(productId);
  if (imageResult.errors.length) {
    console.error("Some official-store product images could not be uploaded.", imageResult.errors);
    return { error: `Product details saved, but ${imageResult.errors.length} image${imageResult.errors.length === 1 ? "" : "s"} could not be uploaded.` };
  }
  return {
    done: "Product updated and published.",
    nonce: (previousState.nonce ?? 0) + 1,
  };
}

export async function changeAdminProductStatusAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireCatalogManagement();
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
    const { error } = await supabase.rpc("admin_restore_platform_product", { p_product_id: productId });
    if (error) {
      console.error("Unable to restore a SpaciMore product.", error);
      return { error: productRpcError(error) };
    }
    revalidateProductPages(productId);
    return { done: "Product restored and published.", nonce: (previousState.nonce ?? 0) + 1 };
  }

  const { data, error } = await supabase.rpc("admin_remove_platform_product", { p_product_id: productId });
  if (error || !isProductRemovalResult(data)) {
    console.error("Unable to remove a SpaciMore product.", error);
    return { error: error ? productRpcError(error) : "The product removal result was invalid. Please refresh and try again." };
  }

  if (data.storage_paths.length) {
    const { error: storageError } = await supabase.storage.from("product-images").remove(data.storage_paths);
    if (storageError) {
      console.error("A SpaciMore product was removed, but image cleanup failed.", storageError);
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

export async function configurePlatformStoreAction(
  previousState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireSuperAdmin();
  const vendorId = formData.get("vendorId");
  if (typeof vendorId !== "string" || !isUuid(vendorId)) {
    return { error: "Choose an eligible SpaciMore Official Store account." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_platform_store", { p_vendor_id: vendorId });
  if (error) {
    console.error("Unable to configure SpaciMore Official Store.", error);
    if (error.code === "42501") return { error: "Only a super admin can configure the official store." };
    if (error.code === "22023") return { error: "An official store has already been configured." };
    if (error.code === "23503") return { error: "This account is not eligible. It must be approved, named SpaciMore Official Store, and have no existing products." };
    return { error: "The official store could not be configured. Check that the official-store migration is applied." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/products/platform");
  return { done: "SpaciMore Official Store configured.", nonce: (previousState.nonce ?? 0) + 1 };
}
