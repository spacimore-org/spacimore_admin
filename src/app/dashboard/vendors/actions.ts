"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type VendorReviewState = { error?: string };

export async function reviewVendorAction(
  _previousState: VendorReviewState,
  formData: FormData,
): Promise<VendorReviewState> {
  await requirePermission("vendors.review");

  const vendorId = formData.get("vendorId");
  const decision = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  if (typeof vendorId !== "string" || !uuidPattern.test(vendorId)) {
    return { error: "This vendor could not be identified." };
  }
  if (decision !== "approved" && decision !== "rejected") {
    return { error: "Choose approve or reject." };
  }
  if (decision === "rejected" && !note) {
    return { error: "Enter a reason before rejecting this vendor." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_vendor", {
    p_vendor_id: vendorId,
    p_decision: decision,
    p_note: note || null,
  });

  if (error) {
    return {
      error: error.code === "42501"
        ? "You do not have permission to review vendors."
        : "The decision could not be saved. Check that the admin migrations are applied and try again.",
    };
  }

  revalidatePath("/dashboard/vendors");
  revalidatePath(`/dashboard/vendors/${vendorId}`);
  redirect(`/dashboard/vendors/${vendorId}?reviewed=${decision}`);
}
