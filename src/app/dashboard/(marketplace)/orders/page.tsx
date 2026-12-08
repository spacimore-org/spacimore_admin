import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const orderStatuses = ["pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"] as const;
const paymentStatuses = ["pending", "paid", "failed"] as const;
const pageSize = 25;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isOrderStatus(value: string | undefined) {
  return orderStatuses.find((status) => status === value) ?? null;
}

function isPaymentStatus(value: string | undefined) {
  return paymentStatuses.find((status) => status === value) ?? null;
}

function formatAmount(amountKobo: number, currency: string) {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

function pageHref(page: number, search: string, status: string | null, payment: string | null) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (status) params.set("status", status);
  if (payment) params.set("payment", payment);
  params.set("page", String(page));
  return `/dashboard/orders?${params.toString()}`;
}

function isFulfillmentAttention(order: { payment_status: string; status: string; stock_conflict: boolean }) {
  return order.stock_conflict || (
    order.payment_status === "paid" && ["pending", "paid"].includes(order.status)
  );
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; payment?: string; q?: string; page?: string }>;
}) {
  await requirePermission("orders.read");
  const params = await searchParams;
  const activeStatus = isOrderStatus(params.status);
  const activePayment = isPaymentStatus(params.payment);
  const search = params.q?.trim().slice(0, 100) ?? "";
  const parsedPage = Number(params.page);
  let page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 100000) : 1;
  const supabase = await createClient();

  let matchingBuyerIds: string[] | null = null;
  let lookupError: string | null = null;
  if (search && !uuidPattern.test(search)) {
    const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
    const { data: matchingBuyers, error } = await supabase
      .from("admin_user_directory")
      .select("id")
      .ilike("email", `%${escapedSearch}%`)
      .limit(100);
    if (error) {
      console.error("Unable to search customer records for the order queue.", error);
      lookupError = "Customer search is unavailable. Try searching by the full order reference.";
    } else {
      matchingBuyerIds = matchingBuyers.map((buyer) => buyer.id);
    }
  }

  const loadOrders = (pageNumber: number) => {
    let query = supabase
      .from("orders")
      .select("id, buyer_id, status, payment_status, stock_conflict, total_kobo, currency, created_at, order_items(count)", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range((pageNumber - 1) * pageSize, pageNumber * pageSize - 1);
    if (activeStatus) query = query.eq("status", activeStatus);
    if (activePayment) query = query.eq("payment_status", activePayment);
    if (search && uuidPattern.test(search)) query = query.eq("id", search);
    else if (search) query = query.in("buyer_id", matchingBuyerIds ?? []);
    return query;
  };

  let orders: Awaited<ReturnType<typeof loadOrders>>["data"] = [];
  let totalCount = 0;
  let ordersError: Awaited<ReturnType<typeof loadOrders>>["error"] = null;
  if (!lookupError) {
    const result = search && !uuidPattern.test(search) && !matchingBuyerIds?.length
      ? { data: [], count: 0, error: null }
      : await loadOrders(page);
    orders = result.data;
    totalCount = result.count ?? 0;
    ordersError = result.error;
    if (ordersError) console.error("Unable to load marketplace orders.", ordersError);

    const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
    if (!ordersError && page > pageCount) {
      page = pageCount;
      const lastPage = await loadOrders(page);
      orders = lastPage.data;
      totalCount = lastPage.count ?? 0;
      ordersError = lastPage.error;
      if (ordersError) console.error("Unable to load the last page of marketplace orders.", ordersError);
    }
  }

  const buyerIds = [...new Set((orders ?? []).map((order) => order.buyer_id))];
  const { data: buyers, error: buyerError } = buyerIds.length
    ? await supabase.from("admin_user_directory").select("id, first_name, last_name").in("id", buyerIds)
    : { data: [], error: null };
  if (buyerError) console.error("Unable to load order customer names.", buyerError);

  const buyerById = new Map((buyers ?? []).map((buyer) => [
    buyer.id,
    [buyer.first_name, buyer.last_name].filter(Boolean).join(" "),
  ]));
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const listUnavailable = ordersError?.code === "PGRST205" || ordersError?.code === "42P01" || ordersError?.code === "42501";

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Orders</p>
          <h1>Order queue</h1>
          <p className="page-description">Review parent orders, payment state, and fulfillment attention without changing shared order status.</p>
        </div>
        <span className="date-chip">{ordersError ? "Unavailable" : `${totalCount.toLocaleString()} orders`}</span>
      </div>
      <form action="/dashboard/orders" className="shipment-filter-form order-filter-form" role="search">
        <label>
          Order status
          <select defaultValue={activeStatus ?? ""} name="status">
            <option value="">All order statuses</option>
            {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label>
          Payment status
          <select defaultValue={activePayment ?? ""} name="payment">
            <option value="">All payment statuses</option>
            {paymentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label>
          Search order reference or customer email
          <input defaultValue={search} maxLength={100} name="q" placeholder="Full order ID or email" type="search" />
        </label>
        <button className="btn-primary" type="submit">Apply filters</button>
      </form>
      {lookupError ? <p className="error-message" role="alert">{lookupError}</p> : null}
      {buyerError ? <p className="order-queue-note" role="status">Some customer names are unavailable; personal details are not shown in this queue.</p> : null}
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order reference</th>
                <th>Customer</th>
                <th>Order date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment status</th>
                <th>Order status</th>
                <th>Next check</th>
              </tr>
            </thead>
            <tbody>
              {ordersError ? (
                <tr>
                  <td className="collection-message" colSpan={8} role="alert">
                    {listUnavailable
                      ? "Orders are not available yet. Apply the marketplace orders migration and admin order-access migration."
                      : "Orders could not be loaded. Check the connection and try again."}
                  </td>
                </tr>
              ) : orders?.length ? orders.map((order) => {
                const attention = isFulfillmentAttention(order);
                const itemCount = order.order_items.reduce((count, item) => count + item.count, 0);
                const nextCheck = order.stock_conflict
                  ? "Resolve stock conflict"
                  : order.payment_status === "paid" && ["pending", "paid"].includes(order.status)
                    ? "Begin vendor fulfillment"
                    : order.payment_status === "pending"
                      ? "Await verified payment"
                      : order.payment_status === "failed"
                        ? "Review failed payment"
                        : "No follow-up flagged";
                return (
                  <tr className={attention ? "order-fulfillment-attention" : undefined} key={order.id}>
                    <td><Link href={`/dashboard/orders/${order.id}`}><code>{order.id.slice(0, 8)}</code></Link></td>
                    <td>{buyerById.get(order.buyer_id) || "Marketplace customer"}</td>
                    <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(order.created_at))}</td>
                    <td>{itemCount}</td>
                    <td>{formatAmount(Number(order.total_kobo), order.currency)}</td>
                    <td><span className={`user-status payment-status-${order.payment_status}`}>{order.payment_status}</span></td>
                    <td><span className={`user-status order-status-${order.status}`}>{order.status}</span></td>
                    <td>{attention ? <strong>{nextCheck}</strong> : nextCheck}</td>
                  </tr>
                );
              }) : (
                <tr>
                  <td className="collection-message" colSpan={8}>
                    {search ? "No orders match this search and the selected filters." : "No orders found for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {!ordersError ? (
          <div className="shipment-pagination">
            <p>{totalCount.toLocaleString()} orders · Page {page} of {pageCount}</p>
            <div>
              {page > 1 ? <Link className="btn-secondary" href={pageHref(page - 1, search, activeStatus, activePayment)}>Previous</Link> : null}
              {page < pageCount ? <Link className="btn-secondary" href={pageHref(page + 1, search, activeStatus, activePayment)}>Next</Link> : null}
            </div>
          </div>
        ) : null}
      </section>
      <p className="order-queue-note">Order and payment records are read-only here. Paid orders awaiting or still in vendor fulfillment are highlighted; only verified workflows may change status.</p>
    </div>
  );
}
