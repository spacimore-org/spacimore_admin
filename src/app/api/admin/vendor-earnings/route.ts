import { NextRequest, NextResponse } from "next/server";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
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

interface EarningsItem {
  vendor_id: string | null;
  vendor_subtotal_kobo: number;
  quantity: number;
  order_created_at: string;
  payment_status: string;
  seller_type: string;
  vendor_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function relationRecord(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) return isRecord(value[0]) ? value[0] : null;
  return isRecord(value) ? value : null;
}

function parseEarningsItem(value: unknown): EarningsItem | null {
  if (!isRecord(value)) return null;
  const order = relationRecord(value.orders);
  const vendor = relationRecord(value.vendor_profiles);
  const subtotal = Number(value.vendor_subtotal_kobo);
  const quantity = Number(value.quantity);
  const orderCreatedAt = order?.created_at;
  const paymentStatus = order?.payment_status;
  const sellerType = vendor?.seller_type;
  const vendorId = value.vendor_id;

  if (
    (vendorId !== null && typeof vendorId !== "string")
    || !Number.isSafeInteger(subtotal)
    || subtotal < 0
    || !Number.isSafeInteger(quantity)
    || quantity < 1
    || typeof orderCreatedAt !== "string"
    || paymentStatus !== "paid"
  ) {
    return null;
  }
  if (vendorId === null) {
    return {
      vendor_id: null,
      vendor_subtotal_kobo: subtotal,
      quantity,
      order_created_at: orderCreatedAt,
      payment_status: paymentStatus,
      seller_type: "",
      vendor_name: "",
    };
  }
  if (!vendor || typeof sellerType !== "string") return null;

  const storeName = typeof vendor.store_name === "string" ? vendor.store_name.trim() : "";
  const businessName = typeof vendor.business_name === "string" ? vendor.business_name.trim() : "";
  const legalName = typeof vendor.legal_full_name === "string" ? vendor.legal_full_name.trim() : "";
  return {
    vendor_id: vendorId,
    vendor_subtotal_kobo: subtotal,
    quantity,
    order_created_at: orderCreatedAt,
    payment_status: paymentStatus,
    seller_type: sellerType,
    vendor_name: storeName || businessName || legalName || "Vendor unavailable",
  };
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
  const canReadOrders = await hasPermission("orders.read");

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
  if (!canReadOrders) {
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
      console.error("Finance vendor earnings total exceeds the supported range.");
      return NextResponse.json({ error: "Vendor earnings total exceeds the supported range." }, { status: 500 });
    }
    return NextResponse.json({ data });
  }

  const vendorMap = new Map<string, VendorRecord>();
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    let query = supabase
      .from("order_items")
      .select("vendor_id, vendor_subtotal_kobo, quantity, orders!inner(created_at, payment_status), vendor_profiles(seller_type, store_name, business_name, legal_full_name)")
      .eq("orders.payment_status", "paid")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (dateFrom) query = query.gte("orders.created_at", `${dateFrom}T00:00:00.000Z`);
    if (dateTo) {
      const endExclusive = new Date(`${dateTo}T00:00:00.000Z`);
      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
      query = query.lt("orders.created_at", endExclusive.toISOString());
    }

    const { data, error } = await query;
    if (error) {
      console.error("Unable to load vendor earnings items.", error);
      return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
    }
    if (!data) {
      console.error("Vendor earnings query returned no result payload.");
      return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
    }

    for (const rawItem of data as unknown[]) {
      const item = parseEarningsItem(rawItem);
      if (!item) {
        console.error("Vendor earnings query returned an invalid item.");
        return NextResponse.json({ error: "Failed to load vendor earnings." }, { status: 500 });
      }
      if (!item.vendor_id) continue;
      if (vendorType && vendorType !== "all" && item.seller_type !== vendorType) continue;

      const record = vendorMap.get(item.vendor_id);
      if (record) {
        record.total_earnings_kobo += item.vendor_subtotal_kobo;
        record.item_count += item.quantity;
        if (!Number.isSafeInteger(record.total_earnings_kobo) || !Number.isSafeInteger(record.item_count)) {
          console.error("Vendor earnings total exceeds the supported range.");
          return NextResponse.json({ error: "Vendor earnings total exceeds the supported range." }, { status: 500 });
        }
        if (item.order_created_at < record.first_order_date) record.first_order_date = item.order_created_at;
        if (item.order_created_at > record.last_order_date) record.last_order_date = item.order_created_at;
      } else {
        vendorMap.set(item.vendor_id, {
          vendor_id: item.vendor_id,
          vendor_name: item.vendor_name,
          seller_type: item.seller_type,
          total_earnings_kobo: item.vendor_subtotal_kobo,
          item_count: item.quantity,
          first_order_date: item.order_created_at,
          last_order_date: item.order_created_at,
        });
      }
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  const data = Array.from(vendorMap.values()).sort(
    (a, b) => b.total_earnings_kobo - a.total_earnings_kobo,
  );
  const totalEarnings = data.reduce((total, record) => total + record.total_earnings_kobo, 0);
  if (!Number.isSafeInteger(totalEarnings)) {
    console.error("Vendor earnings report total exceeds the supported range.");
    return NextResponse.json({ error: "Vendor earnings total exceeds the supported range." }, { status: 500 });
  }
  return NextResponse.json({ data });
}
