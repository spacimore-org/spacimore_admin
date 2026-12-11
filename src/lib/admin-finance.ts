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
): Promise<{ totals: PaidFinancialTotals | null; error: unknown }> {
  const { data, error } = await supabase.rpc("admin_get_finance_overview");
  if (error) return { totals: null, error };
  const totals = parseFinancialTotals(data);
  return totals
    ? { totals, error: null }
    : { totals: null, error: new Error("Finance overview returned an invalid result.") };
}
