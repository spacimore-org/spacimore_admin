import { NextRequest, NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { adminSearchPattern, normalizeAdminSearchQuery } from "@/lib/admin-search";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";
import { parseShipmentListResult } from "@/lib/shipments";

type AdminSearchResult = {
  id: string;
  type: string;
  label: string;
  detail: string;
  href: string;
};

function jsonResponse(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: NextRequest) {
  await requireAdmin();
  const query = normalizeAdminSearchQuery(request.nextUrl.searchParams.get("q"));
  if (query.length < 2) return jsonResponse({ results: [] });

  const [
    canReadOrders,
    canReadUsers,
    canReadVendors,
    canReadProducts,
    canReadShipments,
  ] = await Promise.all([
    hasPermission("orders.read"),
    hasPermission("users.read"),
    hasPermission("vendors.read"),
    hasPermission("products.read"),
    hasPermission("shipments.read"),
  ]);
  const supabase = await createClient();
  const pattern = adminSearchPattern(query);
  const isOrderId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query);

  const [
    customerEmailResult,
    customerFirstNameResult,
    customerLastNameResult,
    vendorStoreNameResult,
    vendorBusinessNameResult,
    vendorLegalNameResult,
    vendorEmailResult,
    productResult,
    orderBuyerResult,
    shipmentResult,
  ] = await Promise.all([
    canReadUsers
      ? supabase.from("admin_user_directory").select("id, email, first_name, last_name").eq("account_role", "buyer").ilike("email", pattern).limit(4)
      : Promise.resolve(null),
    canReadUsers
      ? supabase.from("admin_user_directory").select("id, email, first_name, last_name").eq("account_role", "buyer").ilike("first_name", pattern).limit(4)
      : Promise.resolve(null),
    canReadUsers
      ? supabase.from("admin_user_directory").select("id, email, first_name, last_name").eq("account_role", "buyer").ilike("last_name", pattern).limit(4)
      : Promise.resolve(null),
    canReadVendors
      ? supabase.from("vendor_profiles").select("user_id, store_name, business_name, legal_full_name, verification_status").ilike("store_name", pattern).limit(4)
      : Promise.resolve(null),
    canReadVendors
      ? supabase.from("vendor_profiles").select("user_id, store_name, business_name, legal_full_name, verification_status").ilike("business_name", pattern).limit(4)
      : Promise.resolve(null),
    canReadVendors
      ? supabase.from("vendor_profiles").select("user_id, store_name, business_name, legal_full_name, verification_status").ilike("legal_full_name", pattern).limit(4)
      : Promise.resolve(null),
    canReadVendors
      ? supabase.from("vendor_profiles").select("user_id, store_name, business_name, legal_full_name, verification_status").ilike("contact_email", pattern).limit(4)
      : Promise.resolve(null),
    canReadProducts
      ? supabase.from("products").select("id, vendor_id, name, status").ilike("name", pattern).order("created_at", { ascending: false }).limit(4)
      : Promise.resolve(null),
    canReadOrders && !isOrderId && query.includes("@")
      ? supabase.from("admin_user_directory").select("id").eq("account_role", "buyer").ilike("email", pattern).limit(100)
      : Promise.resolve(null),
    canReadShipments
      ? supabase.rpc("admin_list_shipments", {
        p_search: query,
        p_status: null,
        p_delivery_method: null,
        p_page: 1,
        p_page_size: 4,
      })
      : Promise.resolve(null),
  ]);

  const queryErrors: Array<{ source: string; error: unknown }> = [];
  if (customerEmailResult?.error) queryErrors.push({ source: "customer email", error: customerEmailResult.error });
  if (customerFirstNameResult?.error) queryErrors.push({ source: "customer first name", error: customerFirstNameResult.error });
  if (customerLastNameResult?.error) queryErrors.push({ source: "customer last name", error: customerLastNameResult.error });
  if (vendorStoreNameResult?.error) queryErrors.push({ source: "vendor store name", error: vendorStoreNameResult.error });
  if (vendorBusinessNameResult?.error) queryErrors.push({ source: "vendor business name", error: vendorBusinessNameResult.error });
  if (vendorLegalNameResult?.error) queryErrors.push({ source: "vendor legal name", error: vendorLegalNameResult.error });
  if (vendorEmailResult?.error) queryErrors.push({ source: "vendor email", error: vendorEmailResult.error });
  if (productResult?.error) queryErrors.push({ source: "products", error: productResult.error });
  if (orderBuyerResult?.error) queryErrors.push({ source: "order customer lookup", error: orderBuyerResult.error });
  if (shipmentResult?.error) queryErrors.push({ source: "shipments", error: shipmentResult.error });
  if (queryErrors.length) {
    for (const { source, error } of queryErrors) {
      console.error(`Unable to search ${source}.`, error);
    }
    return jsonResponse({ error: "Search is temporarily unavailable. Try again." }, 500);
  }

  let platformStore: { user_id: string } | null = null;
  if (canReadProducts) {
    const storeResult = await loadPlatformStore(supabase);
    if (storeResult.error) {
      console.error("Unable to identify official-store products during search.", storeResult.error);
      return jsonResponse({ error: "Search is temporarily unavailable. Try again." }, 500);
    }
    platformStore = storeResult.store;
  }

  const results: AdminSearchResult[] = [];
  const customers = new Map<string, {
    id: string;
    email: string | null;
    first_name: string | null;
    last_name: string | null;
  }>();
  for (const result of [customerEmailResult, customerFirstNameResult, customerLastNameResult]) {
    for (const customer of result?.data ?? []) customers.set(customer.id, customer);
  }
  for (const customer of [...customers.values()].slice(0, 4)) {
    const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ");
    results.push({
      id: `customer-${customer.id}`,
      type: "Customer",
      label: name || customer.email || "Customer",
      detail: customer.email || "Marketplace customer",
      href: `/dashboard/users?q=${encodeURIComponent(query)}`,
    });
  }

  const vendors = new Map<string, {
    user_id: string;
    store_name: string | null;
    business_name: string | null;
    legal_full_name: string | null;
    verification_status: string;
  }>();
  for (const result of [vendorStoreNameResult, vendorBusinessNameResult, vendorLegalNameResult, vendorEmailResult]) {
    for (const vendor of result?.data ?? []) vendors.set(vendor.user_id, vendor);
  }
  for (const vendor of [...vendors.values()].slice(0, 4)) {
    results.push({
      id: `vendor-${vendor.user_id}`,
      type: "Vendor",
      label: vendor.store_name || vendor.business_name || vendor.legal_full_name || "Vendor",
      detail: `Application · ${vendor.verification_status}`,
      href: `/dashboard/vendors?q=${encodeURIComponent(query)}`,
    });
  }

  for (const product of productResult?.data ?? []) {
    const isOfficialStoreProduct = product.vendor_id === platformStore?.user_id;
    results.push({
      id: `product-${product.id}`,
      type: "Product",
      label: product.name,
      detail: `${isOfficialStoreProduct ? "Official store" : "Vendor"} product · ${product.status}`,
      href: `/dashboard/products${isOfficialStoreProduct ? "/platform" : ""}?q=${encodeURIComponent(query)}&status=${encodeURIComponent(product.status)}`,
    });
  }

  if (canReadOrders) {
    let orderQuery = supabase
      .from("orders")
      .select("id, status, payment_status")
      .order("created_at", { ascending: false })
      .limit(4);
    if (isOrderId) orderQuery = orderQuery.eq("id", query);
    else if (orderBuyerResult?.data?.length) {
      orderQuery = orderQuery.in("buyer_id", orderBuyerResult.data.map(({ id }) => id));
    }
    if (isOrderId || orderBuyerResult?.data?.length) {
      const { data: orders, error } = await orderQuery;
      if (error) {
        console.error("Unable to search orders.", error);
        return jsonResponse({ error: "Search is temporarily unavailable. Try again." }, 500);
      }
      for (const order of orders ?? []) {
        results.push({
          id: `order-${order.id}`,
          type: "Order",
          label: `Order ${order.id.slice(0, 8)}`,
          detail: `${order.status} · ${order.payment_status}`,
          href: `/dashboard/orders?q=${encodeURIComponent(query)}`,
        });
      }
    }
  }

  if (shipmentResult) {
    const parsedShipments = parseShipmentListResult(shipmentResult.data);
    if (!shipmentResult.error && !parsedShipments) {
      console.error("Shipment search returned an invalid response.");
      return jsonResponse({ error: "Search is temporarily unavailable. Try again." }, 500);
    }
    for (const shipment of parsedShipments?.items ?? []) {
      results.push({
        id: `shipment-${shipment.id}`,
        type: "Shipment",
        label: shipment.tracking_number || `Shipment ${shipment.id.slice(0, 8)}`,
        detail: `${shipment.vendor_name} · ${shipment.status}`,
        href: `/dashboard/shipments?q=${encodeURIComponent(query)}`,
      });
    }
  }

  return jsonResponse({ results: results.slice(0, 24) });
}
