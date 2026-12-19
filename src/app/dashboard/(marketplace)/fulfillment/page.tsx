import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { formatAmount } from "@/lib/format-utils";

interface Order {
  id: string;
  buyer_id: string;
  status: string;
  total_kobo: number;
  currency: string;
  created_at: string;
  payment_status: string;
}

interface Buyer {
  id: string;
  first_name: string;
  last_name: string;
}

export default async function FulfillmentQueuePage() {
  await requirePermission("orders.read");
  const supabase = await createClient();

  const [
    { data: awaitingProcessing, count: awaitingCount, error: awaitingError },
    { data: processing, count: processingCount, error: processingError },
    { data: shipped, count: shippedCount, error: shippedError },
    { data: delivered, count: deliveredCount, error: deliveredError },
    { data: attention, count: attentionCount, error: attentionError },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id, buyer_id, status, total_kobo, currency, created_at, payment_status", { count: "exact" })
      .eq("status", "paid")
      .eq("payment_status", "paid")
      .eq("stock_conflict", false)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id, buyer_id, status, total_kobo, currency, created_at, payment_status", { count: "exact" })
      .eq("status", "processing")
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id, buyer_id, status, total_kobo, currency, created_at, payment_status", { count: "exact" })
      .eq("status", "shipped")
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id, buyer_id, status, total_kobo, currency, created_at, payment_status", { count: "exact" })
      .eq("status", "delivered")
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("orders")
      .select("id, buyer_id, status, total_kobo, currency, created_at, payment_status", { count: "exact" })
      .or("status.in.(pending,cancelled,refunded),stock_conflict.eq.true")
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (awaitingError) console.error("Error loading awaiting processing orders:", awaitingError);
  if (processingError) console.error("Error loading processing orders:", processingError);
  if (shippedError) console.error("Error loading shipped orders:", shippedError);
  if (deliveredError) console.error("Error loading delivered orders:", deliveredError);
  if (attentionError) console.error("Error loading attention orders:", attentionError);

  const buyerIds = new Set<string>();
  [awaitingProcessing, processing, shipped, delivered, attention].forEach((orders) => {
    (orders as Order[] | null)?.forEach((order) => buyerIds.add(order.buyer_id));
  });

  const { data: buyers, error: buyerError } = buyerIds.size
    ? await supabase
        .from("admin_user_directory")
      .select("id, first_name, last_name")
        .in("id", Array.from(buyerIds))
    : { data: [], error: null };
  if (buyerError) console.error("Error loading fulfillment customer names:", buyerError);

  const buyerMap = new Map(
    (buyers as Buyer[] | null || []).map((b) => [
      b.id,
      [b.first_name, b.last_name].filter(Boolean).join(" "),
    ])
  );

  const OrderRow = ({ order }: { order: Order }) => {
    const buyer = buyerMap.get(order.buyer_id);
    return (
      <tr>
        <td>
          <Link href={`/dashboard/orders/${order.id}`}>
            <code>{order.id.slice(0, 8)}</code>
          </Link>
        </td>
        <td>{buyer || "Customer"}</td>
        <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(order.created_at))}</td>
        <td>{formatAmount(Number(order.total_kobo), order.currency)}</td>
        <td>
          <span className={`user-status order-status-${order.status}`}>{order.status}</span>
        </td>
      </tr>
    );
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Fulfillment</p>
          <h1>Fulfillment queue</h1>
          <p className="page-description">View parent orders by recorded fulfillment status. Shipment-level operations are available in the separate Shipments queue.</p>
        </div>
        <span className="date-chip">Queue overview</span>
      </div>

      <div className="fulfillment-status-cards">
        <article className="status-card">
          <h3>Awaiting Processing</h3>
          <p className="status-count">{awaitingError ? "—" : (awaitingCount ?? 0).toLocaleString()}</p>
          <p className="status-note">Paid orders ready for fulfillment</p>
        </article>
        <article className="status-card">
          <h3>Processing</h3>
          <p className="status-count">{processingError ? "—" : (processingCount ?? 0).toLocaleString()}</p>
          <p className="status-note">Currently being packed or prepared</p>
        </article>
        <article className="status-card">
          <h3>Shipped</h3>
          <p className="status-count">{shippedError ? "—" : (shippedCount ?? 0).toLocaleString()}</p>
          <p className="status-note">Left warehouse</p>
        </article>
        <article className="status-card">
          <h3>Delivered</h3>
          <p className="status-count">{deliveredError ? "—" : (deliveredCount ?? 0).toLocaleString()}</p>
          <p className="status-note">Customer received</p>
        </article>
        <article className="status-card attention">
          <h3>Requires Attention</h3>
          <p className="status-count">{attentionError ? "—" : (attentionCount ?? 0).toLocaleString()}</p>
          <p className="status-note">Pending, cancelled, or refunded</p>
        </article>
      </div>

      <section className="panel collection-panel">
        <div className="panel-heading">
          <h2>Awaiting Processing</h2>
          <p>Paid orders ready for fulfillment</p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {awaitingError ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Unable to load orders
                  </td>
                </tr>
              ) : awaitingProcessing?.length ? (
                awaitingProcessing.map((order) => <OrderRow key={order.id} order={order} />)
              ) : (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    No orders awaiting processing
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel collection-panel">
        <div className="panel-heading">
          <h2>Currently Processing</h2>
          <p>Orders being packed or prepared</p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {processingError ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Unable to load orders
                  </td>
                </tr>
              ) : processing?.length ? (
                processing.map((order) => <OrderRow key={order.id} order={order} />)
              ) : (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    No orders currently processing
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel collection-panel">
        <div className="panel-heading">
          <h2>Shipped Orders</h2>
          <p>Orders that have left the warehouse</p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shippedError ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Unable to load orders
                  </td>
                </tr>
              ) : shipped?.length ? (
                shipped.map((order) => <OrderRow key={order.id} order={order} />)
              ) : (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    No shipped orders
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel collection-panel">
        <div className="panel-heading">
          <h2>Delivered Orders</h2>
          <p>Orders that customers have received</p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {deliveredError ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Unable to load orders
                  </td>
                </tr>
              ) : delivered?.length ? (
                delivered.map((order) => <OrderRow key={order.id} order={order} />)
              ) : (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    No delivered orders
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel collection-panel">
        <div className="panel-heading">
          <h2>Requires Attention</h2>
          <p>Paid orders with unresolved statuses or stock conflicts</p>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {attentionError ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Unable to load orders
                  </td>
                </tr>
              ) : attention?.length ? (
                attention.map((order) => <OrderRow key={order.id} order={order} />)
              ) : (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    No orders requiring attention
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel info-panel">
        <h2>Fulfillment notes</h2>
        <ul className="fulfillment-notes">
          <li>This is an order-based overview; it does not represent individual vendor shipments</li>
          <li>Each section shows up to 50 newest orders while its count reflects all matching orders</li>
          <li>Shipment assignment and status history are managed in the separate shipment queue</li>
          <li>No courier integration or external delivery confirmation is represented here</li>
        </ul>
        <Link className="overview-link" href="/dashboard/shipments">Open shipment queue <span aria-hidden="true">→</span></Link>
      </section>
    </div>
  );
}
