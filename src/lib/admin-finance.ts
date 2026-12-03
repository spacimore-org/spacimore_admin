import { createClient } from "@/lib/supabase/server";

export interface PaidFinancialTotals {
  gmvKobo: number;
  commissionKobo: number;
  vendorEarningsKobo: number;
  paidOrderCount: number;
}

function readKobo(value: unknown) {
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFinancialTotals(value: unknown): PaidFinancialTotals | null {
  if (!isRecord(value)) return null;
  const gmvKobo = readKobo(value.gmv_kobo);
  const commissionKobo = readKobo(value.commission_kobo);
  const vendorEarningsKobo = readKobo(value.vendor_earnings_kobo);
  const paidOrderCount = readKobo(value.paid_order_count);
  if (
    gmvKobo === null
    || commissionKobo === null
    || vendorEarningsKobo === null
    || paidOrderCount === null
  ) return null;
  return { gmvKobo, commissionKobo, vendorEarningsKobo, paidOrderCount };
}

export async function getPaidFinancialTotals(
  supabase: Awaited<ReturnType<typeof createClient>>,
  financeRoleOnly = false,
): Promise<{ totals: PaidFinancialTotals | null; error: unknown }> {
  if (financeRoleOnly) {
    const { data, error } = await supabase.rpc("admin_get_finance_overview");
    if (error) return { totals: null, error };
    const totals = parseFinancialTotals(data);
    return totals
      ? { totals, error: null }
      : { totals: null, error: new Error("Finance overview returned an invalid result.") };
  }

  const totals: PaidFinancialTotals = {
    gmvKobo: 0,
    commissionKobo: 0,
    vendorEarningsKobo: 0,
    paidOrderCount: 0,
  };
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("orders")
      .select("id, subtotal_kobo, commission_kobo")
      .eq("payment_status", "paid")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) return { totals: null, error };
    if (!data) return { totals: null, error: new Error("Paid order query returned no result payload.") };

    for (const order of data) {
      const gmv = readKobo(order.subtotal_kobo);
      const commission = readKobo(order.commission_kobo);
      if (gmv === null || commission === null) {
        return { totals: null, error: new Error("A paid order contains an invalid Kobo amount.") };
      }
      totals.gmvKobo += gmv;
      totals.commissionKobo += commission;
      totals.paidOrderCount += 1;
    }
    if (data.length < pageSize) break;
  }

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("order_items")
      .select("id, vendor_subtotal_kobo, orders!inner(payment_status)")
      .eq("orders.payment_status", "paid")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) return { totals: null, error };
    if (!data) return { totals: null, error: new Error("Paid order items query returned no result payload.") };

    for (const item of data) {
      const earnings = readKobo(item.vendor_subtotal_kobo);
      if (earnings === null) {
        return { totals: null, error: new Error("A paid order item contains an invalid Kobo amount.") };
      }
      totals.vendorEarningsKobo += earnings;
    }
    if (data.length < pageSize) break;
  }

  if (
    !Number.isSafeInteger(totals.gmvKobo)
    || !Number.isSafeInteger(totals.commissionKobo)
    || !Number.isSafeInteger(totals.vendorEarningsKobo)
  ) {
    return { totals: null, error: new Error("A financial total exceeds the supported Kobo range.") };
  }
  return { totals, error: null };
}
