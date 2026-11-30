"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ProductReviewState = { error?: string; done?: string };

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
