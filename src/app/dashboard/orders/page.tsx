import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const filters = [
  { value: "all", label: "All" },
  { value: "attention", label: "Follow-up" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
] as const;

type OrderFilter = (typeof filters)[number]["value"];

function isOrderFilter(value: string | undefined): value is OrderFilter {
  return filters.some((filter) => filter.value === value);
}

function formatAmount(amountKobo: number, currency: string) {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

function getFilterHref(status: OrderFilter, query: string) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (query) params.set("q", query);
  const search = params.toString();
  return `/dashboard/orders${search ? `?${search}` : ""}`;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requirePermission("orders.read");
  const params = await searchParams;
  const activeStatus = isOrderFilter(params.status) ? params.status : "all";
  const search = params.q?.trim().slice(0, 100) ?? "";
  const supabase = await createClient();
  let ordersQuery = supabase
    .from("orders")
    .select("id, buyer_id, status, subtotal_kobo, total_kobo, currency, created_at, order_items(count)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (activeStatus === "attention") {
    ordersQuery = ordersQuery.in("status", ["pending", "paid", "cancelled", "refunded"]);
  } else if (activeStatus !== "all") {
    ordersQuery = ordersQuery.eq("status", activeStatus);
  }
  const { data: orders, error } = await ordersQuery;

  if (error) console.error("Unable to load marketplace orders.", error);

  const buyerIds = [...new Set((orders ?? []).map((order) => order.buyer_id))];
  const { data: buyers, error: buyerError } = buyerIds.length
    ? await supabase.from("admin_user_directory").select("id, email, first_name, last_name").in("id", buyerIds)
    : { data: [], error: null };
  if (buyerError) console.error("Unable to load order customer details.", buyerError);

  const buyerById = new Map((buyers ?? []).map((buyer) => [
    buyer.id,
    {
      name: [buyer.first_name, buyer.last_name].filter(Boolean).join(" "),
      email: buyer.email,
    },
  ]));
  const filteredOrders = (orders ?? []).filter((order) => {
    if (!search) return true;
    const buyer = buyerById.get(order.buyer_id);
    return order.id.toLowerCase().includes(search.toLowerCase())
      || (buyer?.email ?? "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Orders</p>
          <h1>Order queue</h1>
          <p className="page-description">Review recent marketplace orders and identify cases needing follow-up.</p>
        </div>
        <span className="date-chip">{error ? "Unavailable" : `${orders?.length ?? 0} recent orders`}</span>
      </div>
      <nav aria-label="Filter orders by status" className="vendor-filters">
        {filters.map(({ value, label }) => (
          <Link
            aria-current={activeStatus === value ? "page" : undefined}
            className={activeStatus === value ? "active" : undefined}
            href={getFilterHref(value, search)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>
      <form action="/dashboard/orders" className="order-search" role="search">
        {activeStatus !== "all" && <input name="status" type="hidden" value={activeStatus} />}
        <label htmlFor="order-search-query">Search recent order ID or customer email</label>
        <div>
          <input defaultValue={search} id="order-search-query" maxLength={100} name="q" type="search" />
          <button type="submit">Search</button>
        </div>
      </form>
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Placed</th><th>Items</th><th>Total</th><th>Status</th><th>Next check</th></tr>
            </thead>
            <tbody>
              {error ? (
                <tr>
                  <td className="collection-message" colSpan={7} role="alert">
                    {error.code === "PGRST205" || error.code === "42P01" || error.code === "42501"
                      ? "Orders are not available yet. Apply the marketplace orders migration and admin order-access migration."
                      : "Orders could not be loaded. Check your connection and try again."}
                  </td>
                </tr>
              ) : filteredOrders.length ? filteredOrders.map((order) => {
                const buyer = buyerById.get(order.buyer_id);
                const itemCount = order.order_items.reduce((count, item) => count + item.count, 0);
                return (
                  <tr key={order.id}>
                    <td><Link href={`/dashboard/orders/${order.id}`}><code>{order.id.slice(0, 8)}</code></Link></td>
                    <td>{buyer?.name || buyer?.email || "Marketplace customer"}{buyer?.name && buyer.email ? <small className="order-customer-email">{buyer.email}</small> : null}</td>
                    <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(order.created_at))}</td>
                    <td>{itemCount}</td>
                    <td>{formatAmount(Number(order.total_kobo), order.currency)}</td>
                    <td><span className={`user-status order-status-${order.status}`}>{order.status}</span></td>
                    <td>{order.status === "pending" ? "Verify payment" : order.status === "paid" ? "Begin fulfillment" : order.status === "cancelled" ? "Review cancellation" : order.status === "refunded" ? "Review refund" : "No follow-up flagged"}</td>
                  </tr>
                );
              }) : (
                <tr>
                  <td className="collection-message" colSpan={7}>
                    {search ? "No recent orders match this search." : "No orders found for this status."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="order-queue-note">Showing up to 100 newest orders. This queue is read-only; payment and delivery statuses are controlled by verified marketplace workflows.</p>
      </section>
    </div>
  );
}
