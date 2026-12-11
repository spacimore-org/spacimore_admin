"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function dispatchQueuedCustomerEmails() {
  const webUrl = process.env.SPACIMORE_WEB_URL;
  const token = process.env.CUSTOMER_NOTIFICATION_DISPATCH_TOKEN;
  if (!webUrl || !token) {
    console.error("Customer emails remain queued; SPACIMORE_WEB_URL and CUSTOMER_NOTIFICATION_DISPATCH_TOKEN are not configured.");
    return false;
  }
  try {
    const response = await fetch(new URL("/api/customer-notifications/dispatch", webUrl), {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      console.error("Customer email dispatch returned a non-success status.", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Customer emails remain queued because the storefront dispatcher could not be reached.", error);
    return false;
  }
}

export async function updateCustomerOrderRequestAction(formData: FormData): Promise<void> {

  const orderId = readFormString(formData, "order_id");
  const requestId = readFormString(formData, "request_id");
  const action = readFormString(formData, "action");
  const note = readFormString(formData, "note");
  const refundReference = readFormString(formData, "refund_reference");
  if (!uuidPattern.test(orderId)) redirect("/dashboard/orders?request_error=invalid");
  if (
    !uuidPattern.test(requestId)
    || !["approve", "reject", "items_received", "refund_recorded"].includes(action)
    || note.length > 1000
    || refundReference.length > 120
    || (action === "refund_recorded" && refundReference.length < 3)
  ) {
    redirect(`/dashboard/orders/${orderId}?request_error=invalid`);
  }
  if (action === "approve" || action === "reject") {
    await requirePermission("orders.requests.review");
  } else if (action === "items_received") {
    await requirePermission("orders.returns.receive");
  } else if (action === "refund_recorded") {
    await requirePermission("orders.refunds.record");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_customer_order_request", {
    p_request_id: requestId,
    p_action: action,
    p_note: note || null,
    p_refund_reference: refundReference || null,
  });
  if (error) {
    console.error("Unable to update the customer order request.", error);
    const reason = error.code === "42501"
      ? "forbidden"
      : error.code === "P0002"
        ? "request-unavailable"
        : error.code === "22023"
          ? "request-not-updatable"
          : "update-failed";
    redirect(`/dashboard/orders/${orderId}?request_error=${reason}`);
  }

  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard/orders");
  const emailDispatched = await dispatchQueuedCustomerEmails();
  redirect(
    `/dashboard/orders/${orderId}?request_updated=1${emailDispatched ? "" : "&notification=pending"}`,
  );
}
