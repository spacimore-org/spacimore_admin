import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

interface VendorRecord {
  vendor_id: string;
  vendor_name: string;
  seller_type: string;
  total_earnings_kobo: number;
  item_count: number;
  first_order_date: string;
  last_order_date: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseVendorRecord(value: unknown): VendorRecord | null {
  if (!isRecord(value)) return null;
  const totalEarnings = Number(value.total_earnings_kobo);
  const itemCount = Number(value.item_count);
  if (
    typeof value.vendor_id !== "string"
    || typeof value.vendor_name !== "string"
    || !["individual", "business"].includes(String(value.seller_type))
    || !Number.isSafeInteger(totalEarnings)
    || totalEarnings < 0
    || !Number.isSafeInteger(itemCount)
    || itemCount < 0
    || typeof value.first_order_date !== "string"
    || !Number.isFinite(Date.parse(value.first_order_date))
    || typeof value.last_order_date !== "string"
    || !Number.isFinite(Date.parse(value.last_order_date))
  ) return null;
  return {
    vendor_id: value.vendor_id,
    vendor_name: value.vendor_name,
    seller_type: String(value.seller_type),
    total_earnings_kobo: totalEarnings,
    item_count: itemCount,
    first_order_date: value.first_order_date,
    last_order_date: value.last_order_date,
  };
}

function isDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export async function GET(request: NextRequest) {
  await requirePermission("vendor_earnings.read");

  const dateFrom = request.nextUrl.searchParams.get("dateFrom");
  const dateTo = request.nextUrl.searchParams.get("dateTo");
  const vendorType = request.nextUrl.searchParams.get("vendorType");
  if (
    (dateFrom && !isDateOnly(dateFrom))
    || (dateTo && !isDateOnly(dateTo))
    || (dateFrom && dateTo && dateFrom > dateTo)
    || (vendorType && !["all", "individual", "business"].includes(vendorType))
  ) {
    return NextResponse.json({ error: "Invalid report filters." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: result, error } = await supabase.rpc("admin_get_vendor_earnings", {
    p_date_from: dateFrom,
    p_date_to: dateTo,
    p_seller_type: vendorType && vendorType !== "all" ? vendorType : null,
  });
  if (error) {
    console.error("Unable to load vendor earnings through the finance reporting RPC.", error);
    return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
  }
  if (!Array.isArray(result)) {
    console.error("Finance vendor earnings RPC returned an invalid result.");
    return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
  }
  const parsedRecords = result.map(parseVendorRecord);
  if (parsedRecords.some((record) => record === null)) {
    console.error("Finance vendor earnings RPC returned an invalid vendor record.");
    return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
  }
  const data = parsedRecords.filter((record): record is VendorRecord => record !== null);
  const totalEarnings = data.reduce((total, record) => total + record.total_earnings_kobo, 0);
  if (!Number.isSafeInteger(totalEarnings)) {
    console.error("Vendor earnings report total exceeds the supported range.");
    return NextResponse.json({ error: "Vendor earnings total exceeds the supported range." }, { status: 500 });
  }
  return NextResponse.json({ data });
}
