"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { deliveryMethods, shipmentStatuses } from "@/lib/shipments";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function shipmentErrorUrl(orderId: string, reason: string) {
  return `/dashboard/shipments/create?order_id=${encodeURIComponent(orderId)}&error=${reason}`;
}

export async function createShipmentsAction(formData: FormData): Promise<void> {
  await requirePermission("shipments.manage");
  const orderId = readFormString(formData, "order_id");
  if (!uuidPattern.test(orderId)) redirect("/dashboard/shipments?error=invalid-order");

  const vendorIds = [...new Set(
    [...formData.keys()]
      .filter((key) => key.startsWith("delivery_method_"))
      .map((key) => key.slice("delivery_method_".length)),
  )];
  if (!vendorIds.length || vendorIds.some((vendorId) => !uuidPattern.test(vendorId))) {
    redirect(shipmentErrorUrl(orderId, "invalid-plan"));
  }

  const deliveryPlans: {
    vendor_id: string;
    delivery_method: string;
    delivery_fee_kobo: number;
    delivery_partner_id: string | null;
  }[] = [];

  for (const vendorId of vendorIds) {
    const method = readFormString(formData, `delivery_method_${vendorId}`);
    const feeValue = readFormString(formData, `delivery_fee_kobo_${vendorId}`);
    const partnerId = readFormString(formData, `delivery_partner_id_${vendorId}`);
    const feeKobo = Number(feeValue);
    if (
      !deliveryMethods.some((candidate) => candidate === method)
      || !/^\d+$/.test(feeValue)
      || !Number.isSafeInteger(feeKobo)
      || feeKobo < 0
      || (partnerId && !uuidPattern.test(partnerId))
      || (method !== "third_party" && partnerId)
    ) {
      redirect(shipmentErrorUrl(orderId, "invalid-plan"));
    }
    deliveryPlans.push({
      vendor_id: vendorId,
      delivery_method: method,
      delivery_fee_kobo: feeKobo,
      delivery_partner_id: partnerId || null,
    });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_create_shipments_for_order", {
    p_order_id: orderId,
    p_delivery_plans: deliveryPlans,
  });
  if (error) {
    console.error("Unable to create shipments for the paid order.", error);
    const reason = error.code === "42501"
      ? "forbidden"
      : error.code === "P0002"
        ? "order-unavailable"
        : error.code === "22023"
          ? "order-not-ready"
          : "save-failed";
    redirect(shipmentErrorUrl(orderId, reason));
  }

  const createdCount =
    typeof data === "object" && data !== null && "created_count" in data
      && typeof data.created_count === "number" && Number.isSafeInteger(data.created_count)
      ? data.created_count
      : null;
  if (createdCount === null) {
    console.error("Shipment creation returned an unexpected response.");
    redirect(shipmentErrorUrl(orderId, "save-failed"));
  }

  revalidatePath("/dashboard/shipments");
  revalidatePath(`/dashboard/orders/${orderId}`);
  redirect(`/dashboard/shipments?q=${encodeURIComponent(orderId)}&created=${createdCount}`);
}

export async function updateShipmentStatusAction(formData: FormData): Promise<void> {
  await requirePermission("shipments.manage");
  const shipmentId = readFormString(formData, "shipment_id");
  const nextStatus = readFormString(formData, "status");
  const description = readFormString(formData, "description");
  if (
    !uuidPattern.test(shipmentId)
    || !shipmentStatuses.some((status) => status === nextStatus)
    || description.length > 500
  ) {
    redirect(`/dashboard/shipments?error=invalid-update`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_shipment_status", {
    p_shipment_id: shipmentId,
    p_next_status: nextStatus,
    p_description: description || null,
  });
  if (error) {
    console.error("Unable to update shipment status.", error);
    const reason = error.code === "42501"
      ? "forbidden"
      : error.code === "P0002"
        ? "shipment-unavailable"
        : error.code === "22023"
          ? "invalid-transition"
          : "update-failed";
    redirect(`/dashboard/shipments/${shipmentId}?error=${reason}`);
  }

  revalidatePath("/dashboard/shipments");
  revalidatePath(`/dashboard/shipments/${shipmentId}`);
  redirect(`/dashboard/shipments/${shipmentId}?updated=1`);
}

export async function updateShipmentDetailsAction(formData: FormData): Promise<void> {
  await requirePermission("shipments.manage");
  const shipmentId = readFormString(formData, "shipment_id");
  const pickupAddress = readFormString(formData, "pickup_address");
  const estimatedDate = readFormString(formData, "estimated_delivery_date");
  const feeValue = readFormString(formData, "delivery_fee_kobo");
  const method = readFormString(formData, "delivery_method");
  const partnerId = readFormString(formData, "delivery_partner_id");
  const feeKobo = Number(feeValue);

  if (!uuidPattern.test(shipmentId)) {
    redirect("/dashboard/shipments?error=invalid-update");
  }
  if (
    !deliveryMethods.some((candidate) => candidate === method)
    || !/^\d+$/.test(feeValue)
    || !Number.isSafeInteger(feeKobo)
    || feeKobo < 0
    || (partnerId && !uuidPattern.test(partnerId))
    || (method !== "third_party" && partnerId)
    || pickupAddress.length > 1000
    || (estimatedDate && !/^\d{4}-\d{2}-\d{2}$/.test(estimatedDate))
  ) {
    redirect(`/dashboard/shipments/${shipmentId}?error=invalid-details`);
  }
  if (estimatedDate) {
    const date = new Date(`${estimatedDate}T00:00:00.000Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== estimatedDate) {
      redirect(`/dashboard/shipments/${shipmentId}?error=invalid-details`);
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_shipment_details", {
    p_shipment_id: shipmentId,
    p_delivery_method: method,
    p_delivery_partner_id: partnerId || null,
    p_delivery_fee_kobo: feeKobo,
    p_pickup_address: pickupAddress || null,
    p_estimated_delivery_date: estimatedDate || null,
  });
  if (error) {
    console.error("Unable to update shipment details.", error);
    const reason = error.code === "42501"
      ? "forbidden"
      : error.code === "P0002"
        ? "shipment-unavailable"
        : error.code === "22023"
          ? "invalid-details"
          : "update-failed";
    redirect(`/dashboard/shipments/${shipmentId}?error=${reason}`);
  }

  revalidatePath("/dashboard/shipments");
  revalidatePath(`/dashboard/shipments/${shipmentId}`);
  redirect(`/dashboard/shipments/${shipmentId}?details-saved=1`);
}
