"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const pagePath = "/dashboard/warehousing";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fulfilmentStatuses = [
  "awaiting_picking",
  "picking",
  "packed",
  "ready_for_dispatch",
  "dispatched",
  "completed",
  "cancelled",
] as const;

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readNonNegativeInteger(formData: FormData, key: string) {
  const value = readFormString(formData, key);
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function failWarehouseAction(error: { code: string }, operation: string): never {
  console.error(`Unable to ${operation}.`, error);
  const reason = error.code === "42501"
    ? "forbidden"
    : error.code === "P0002"
      ? "record-unavailable"
      : error.code === "22023"
        ? "invalid-details"
        : error.code === "23505"
          ? "duplicate"
          : error.code === "PGRST202"
            ? "migration-missing"
            : "save-failed";
  redirect(`${pagePath}?error=${reason}`);
}

export async function createWarehouseHubAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const code = readFormString(formData, "code").toUpperCase();
  const name = readFormString(formData, "name");
  const address = readFormString(formData, "address");
  if (!/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code) || name.length < 2 || name.length > 160 || address.length < 5 || address.length > 500) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_create_warehouse_hub", {
    p_code: code,
    p_name: name,
    p_address: { formatted: address },
  });
  if (error) failWarehouseAction(error, "create a warehouse hub");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=hub-created`);
}

export async function reviewMerchantSubscriptionAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const subscriptionId = readFormString(formData, "subscriptionId");
  const action = readFormString(formData, "reviewAction");
  if (!uuidPattern.test(subscriptionId) || !["start", "activate", "reject", "approve_upgrade", "reject_upgrade"].includes(action)) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_merchant_subscription", {
    p_id: subscriptionId,
    p_action: action,
  });
  if (error) failWarehouseAction(error, "review a merchant subscription");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=subscription-reviewed`);
}

export async function receiveMerchantInboundAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const inboundId = readFormString(formData, "inboundId");
  const weightText = readFormString(formData, "verifiedWeight");
  const weight = Number(weightText);
  if (!uuidPattern.test(inboundId) || !/^\d+(?:\.\d{1,3})?$/.test(weightText) || !Number.isFinite(weight) || weight > 100000) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_receive_merchant_inbound", {
    p_inbound_id: inboundId,
    p_verified_weight_kg: weight,
  });
  if (error) failWarehouseAction(error, "receive an inbound shipment");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=inbound-received`);
}

export async function updateMerchantInboundItemAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const itemId = readFormString(formData, "itemId");
  const received = readNonNegativeInteger(formData, "received");
  const accepted = readNonNegativeInteger(formData, "accepted");
  const rejected = readNonNegativeInteger(formData, "rejected");
  const damaged = readNonNegativeInteger(formData, "damaged");
  const barcode = readFormString(formData, "barcode");
  const notes = readFormString(formData, "notes");
  if (
    !uuidPattern.test(itemId)
    || received === null || accepted === null || rejected === null || damaged === null
    || barcode.length > 120 || notes.length > 1000
  ) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_merchant_inbound_item", {
    p_item_id: itemId,
    p_received_quantity: received,
    p_accepted_quantity: accepted,
    p_rejected_quantity: rejected,
    p_damaged_quantity: damaged,
    p_barcode: barcode || null,
    p_qc_notes: notes || null,
  });
  if (error) failWarehouseAction(error, "save inbound quality-control details");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=qc-saved`);
}

export async function allocateMerchantInboundItemAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const itemId = readFormString(formData, "itemId");
  const hubId = readFormString(formData, "hubId");
  if (!uuidPattern.test(itemId) || !uuidPattern.test(hubId)) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_allocate_merchant_inbound_item", {
    p_item_id: itemId,
    p_hub_id: hubId,
  });
  if (error) failWarehouseAction(error, "allocate inbound stock");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=stock-allocated`);
}

export async function updateMerchantFulfilmentAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const jobId = readFormString(formData, "jobId");
  const status = readFormString(formData, "status");
  const description = readFormString(formData, "description");
  if (!uuidPattern.test(jobId) || !fulfilmentStatuses.some((candidate) => candidate === status) || description.length > 500) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_merchant_fulfilment_status", {
    p_job_id: jobId,
    p_status: status,
    p_description: description || null,
  });
  if (error) failWarehouseAction(error, "update merchant fulfilment");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=fulfilment-updated`);
}

export async function confirmMerchantInboundChargeAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const inboundId = readFormString(formData, "inboundId");
  if (!uuidPattern.test(inboundId)) redirect(`${pagePath}?error=invalid-details`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_confirm_merchant_inbound_charge", {
    p_inbound_id: inboundId,
  });
  if (error) failWarehouseAction(error, "confirm the inbound charge");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=charge-confirmed`);
}

export async function createMerchantStockTransferAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const vendorId = readFormString(formData, "vendorId");
  const sourceHubId = readFormString(formData, "sourceHubId");
  const destinationHubId = readFormString(formData, "destinationHubId");
  let items: unknown;
  try {
    items = JSON.parse(readFormString(formData, "items"));
  } catch {
    redirect(`${pagePath}?error=invalid-details`);
  }
  if (
    !uuidPattern.test(vendorId) || !uuidPattern.test(sourceHubId) || !uuidPattern.test(destinationHubId)
    || !Array.isArray(items) || items.length === 0
  ) {
    redirect(`${pagePath}?error=invalid-details`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_create_merchant_stock_transfer", {
    p_vendor_id: vendorId,
    p_source_hub_id: sourceHubId,
    p_destination_hub_id: destinationHubId,
    p_items: items,
  });
  if (error) failWarehouseAction(error, "create a stock transfer");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=transfer-created`);
}

export async function receiveMerchantStockTransferAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.manage");
  const transferId = readFormString(formData, "transferId");
  if (!uuidPattern.test(transferId)) redirect(`${pagePath}?error=invalid-details`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_receive_merchant_stock_transfer", {
    p_transfer_id: transferId,
  });
  if (error) failWarehouseAction(error, "receive a stock transfer");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=transfer-received`);
}

export async function updateInboundProcessingPricingAction(formData: FormData): Promise<void> {
  await requirePermission("warehousing.pricing.manage");
  const naira = readFormString(formData, "rateNaira");
  if (!/^\d+(?:\.\d{1,2})?$/.test(naira)) redirect(`${pagePath}?error=invalid-details`);
  const amountKobo = Math.round(Number(naira) * 100);
  if (!Number.isSafeInteger(amountKobo) || amountKobo < 0) redirect(`${pagePath}?error=invalid-details`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_merchant_operational_pricing", {
    p_setting_key: "premium_inbound_processing_per_kg_kobo",
    p_amount_kobo: amountKobo,
  });
  if (error) failWarehouseAction(error, "update inbound processing pricing");

  revalidatePath(pagePath);
  redirect(`${pagePath}?success=pricing-updated`);
}
