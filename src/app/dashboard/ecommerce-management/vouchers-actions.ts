"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export type VoucherActionState = { error?: string; done?: string };

export async function createVoucherAction(
  _previousState: VoucherActionState,
  formData: FormData,
): Promise<VoucherActionState> {
  await requirePermission("dashboard.ecommerce.read");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const discountType = String(formData.get("discountType") ?? "");
  const discountValueInput = Number(String(formData.get("discountValue") ?? ""));
  const minimumSpendInput = Number(String(formData.get("minimumSpend") ?? "0"));
  const maximumDiscountInput = Number(String(formData.get("maximumDiscount") ?? ""));
  const totalLimitInput = Number(String(formData.get("totalLimit") ?? ""));
  const perCustomerLimit = Number(String(formData.get("perCustomerLimit") ?? "1"));
  const startsAt = String(formData.get("startsAt") ?? "");
  const expiresAt = String(formData.get("expiresAt") ?? "");

  if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code)) {
    return { error: "Use 3–32 letters, numbers, underscores or hyphens." };
  }
  if (!["fixed", "percentage"].includes(discountType) || !Number.isFinite(discountValueInput) || discountValueInput <= 0) {
    return { error: "Enter a valid discount type and value." };
  }
  if (!Number.isFinite(minimumSpendInput) || minimumSpendInput < 0) {
    return { error: "Enter a valid minimum spend." };
  }

  const discountValue = discountType === "fixed"
    ? Math.round(discountValueInput * 100)
    : Math.round(discountValueInput * 100);
  if (discountType === "percentage" && discountValue > 10000) {
    return { error: "Percentage discount cannot exceed 100%." };
  }

  const maximumDiscount = maximumDiscountInput > 0
    ? Math.round(maximumDiscountInput * 100)
    : null;
  const totalLimit = Number.isInteger(totalLimitInput) && totalLimitInput > 0
    ? totalLimitInput
    : null;
  if (!Number.isInteger(perCustomerLimit) || perCustomerLimit < 1) {
    return { error: "Per-customer limit must be at least 1." };
  }
  if (!startsAt || !/^\d{4}-\d{2}-\d{2}T/.test(startsAt)) {
    return { error: "Enter a valid start date." };
  }
  if (expiresAt && (!/^\d{4}-\d{2}-\d{2}T/.test(expiresAt) || new Date(expiresAt) <= new Date(startsAt))) {
    return { error: "Expiry must be later than the start date." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_create_voucher", {
    p_code: code,
    p_discount_type: discountType,
    p_discount_value: discountValue,
    p_minimum_subtotal_kobo: Math.round(minimumSpendInput * 100),
    p_maximum_discount_kobo: maximumDiscount,
    p_total_usage_limit: totalLimit,
    p_per_customer_limit: perCustomerLimit,
    p_starts_at: new Date(startsAt).toISOString(),
    p_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
  });
  if (error) {
    if (error.code === "23505") return { error: "That voucher code is already in use." };
    return { error: "The voucher could not be created. Confirm the voucher migration is applied." };
  }

  revalidatePath("/dashboard/ecommerce-management/promotions-discounts");
  return { done: `Voucher ${code} created.` };
}

export async function setVoucherActiveAction(formData: FormData): Promise<void> {
  await requirePermission("dashboard.ecommerce.read");
  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const supabase = await createClient();
  await supabase.rpc("admin_set_voucher_active", { p_id: id, p_is_active: isActive });
  revalidatePath("/dashboard/ecommerce-management/promotions-discounts");
}
