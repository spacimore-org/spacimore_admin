import Link from "next/link";
import { notFound } from "next/navigation";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { updateCustomerOrderRequestAction } from "../actions";
import { parseShipmentListResult, type ShipmentListItem } from "@/lib/shipments";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type OrderRequestItem = { order_item_id: string; product_name: string; quantity: number };
type OrderRequest = {
  id: string;
  request_type: "cancellation" | "return";
  status: string;
  reason: string;
  resolution_note: string | null;
  refund_amount_kobo: number;
  refund_reference: string | null;
  created_at: string;
  items: OrderRequestItem[];
};

const addressLabels: Record<string, string> = {
  full_name: "Recipient",
  name: "Recipient",
  first_name: "First name",
  last_name: "Last name",
  phone: "Phone",
  address: "Address",
  address_line_1: "Address",
  address_line_2: "Address line 2",
  city: "City",
  state: "State",
  region: "Region",
  postal_code: "Postal code",
  country: "Country",
};

function getAddressEntries(address: unknown) {
  if (!address || typeof address !== "object" || Array.isArray(address)) return [];
  return Object.entries(address)
    .filter(([key, value]) => key in addressLabels && (typeof value === "string" || typeof value === "number"))
    .map(([key, value]) => [addressLabels[key], String(value).slice(0, 200)] as const);
}

function formatAmount(amountKobo: number, currency: string) {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

function formatDate(value: string | null) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value)) + " UTC";
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOrderRequests(value: unknown): OrderRequest[] | null {
  if (!Array.isArray(value)) return null;
  const requests: OrderRequest[] = [];
  for (const request of value) {
    if (!isRecord(request) || !Array.isArray(request.items)) return null;
    if (
      typeof request.id !== "string"
      || (request.request_type !== "cancellation" && request.request_type !== "return")
      || typeof request.status !== "string"
      || typeof request.reason !== "string"
      || (request.resolution_note !== null && typeof request.resolution_note !== "string")
      || !Number.isSafeInteger(Number(request.refund_amount_kobo))
      || (request.refund_reference !== null && typeof request.refund_reference !== "string")
      || typeof request.created_at !== "string"
    ) return null;
    const items: OrderRequestItem[] = [];
    for (const item of request.items) {
      if (
        !isRecord(item)
        || typeof item.order_item_id !== "string"
        || typeof item.product_name !== "string"
        || !Number.isSafeInteger(Number(item.quantity))
      ) return null;
      items.push({
        order_item_id: item.order_item_id,
        product_name: item.product_name,
        quantity: Number(item.quantity),
      });
    }
    requests.push({
      id: request.id,
      request_type: request.request_type,
      status: request.status,
      reason: request.reason,
      resolution_note: typeof request.resolution_note === "string" ? request.resolution_note : null,
      refund_amount_kobo: Number(request.refund_amount_kobo),
      refund_reference: typeof request.refund_reference === "string" ? request.refund_reference : null,
      created_at: request.created_at,
      items,
    });
  }
  return requests;
}

function getOrderRequestErrorMessage(error: string | undefined) {
  switch (error) {
    case "invalid": return "The order request update is invalid.";
    case "forbidden": return "You do not have permission to manage customer order requests.";
    case "request-unavailable": return "The customer request could not be found.";
    case "request-not-updatable": return "This request can no longer be updated. Refresh and review its latest status.";
    case "update-failed": return "The customer request update failed.";
    default: return null;
  }
}

function getNextCheck(status: string) {
  switch (status) {
    case "pending": return "Wait for verified payment confirmation. Do not mark as paid manually.";
    case "paid": return "Await seller fulfillment. Delivery is not confirmed by payment.";
    case "cancelled": return "Review cancellation communication and payment reconciliation.";
    case "refunded": return "Review the refund record and customer communication.";
    case "processing": return "Seller fulfillment is in progress.";
    case "shipped": return "Track delivery through the authorized logistics workflow.";
    case "delivered": return "No follow-up flagged by the recorded order status.";
    default: return "Review the recorded order status.";
  }
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ request_error?: string; request_updated?: string; notification?: string }>;
}) {
  await requirePermission("orders.read");
  const [
    canReadAddress,
    canReadShipments,
    canManageShipments,
    canReviewRequests,
    canReceiveReturns,
    canRecordRefunds,
  ] = await Promise.all([
    hasPermission("orders.address.read"),
    hasPermission("shipments.read"),
    hasPermission("shipments.manage"),
    hasPermission("orders.requests.review"),
    hasPermission("orders.returns.receive"),
    hasPermission("orders.refunds.record"),
  ]);
  const [{ id }, paramsResult] = await Promise.all([params, searchParams]);
  if (!uuidPattern.test(id)) notFound();

  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id, buyer_id, status, payment_status, stock_conflict, subtotal_kobo, commission_kobo, total_kobo, currency, paystack_reference, paid_at, created_at, updated_at, order_items(id, product_name, product_id, vendor_id, unit_price_kobo, quantity, line_total_kobo, vendor_subtotal_kobo, commission_kobo)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Unable to load order details.", error);
    return (
      <div className="page-content">
        <p className="eyebrow">Operations / Orders</p>
        <h1>Order details unavailable</h1>
        <p className="page-description" role="alert">
          {error.code === "PGRST205" || error.code === "42P01" || error.code === "42501"
            ? "Order details are not available. Apply the marketplace orders and admin order-access migrations."
            : "Order details could not be loaded. Check your connection and try again."}
        </p>
        <Link className="overview-link" href="/dashboard/orders">Back to orders</Link>
      </div>
    );
  }
  if (!order) notFound();

  let deliveryAddress: unknown = null;
  if (canReadAddress) {
    const { data: addressData, error: addressError } = await supabase.rpc(
      "admin_get_order_delivery_address",
      { p_order_id: id },
    );

    if (addressError) {
      console.error("Unable to load the order delivery address.", addressError);
    } else {
      deliveryAddress = addressData;
    }
  }

  let shipments: ShipmentListItem[] = [];
  let shipmentInfoUnavailable = false;
  if (canReadShipments) {
    try {
      const { data: shipmentData, error: shipmentError } = await supabase.rpc("admin_list_shipments", {
        p_search: id,
        p_status: null,
        p_delivery_method: null,
        p_page: 1,
        p_page_size: 100,
      });
      if (shipmentError) {
        console.error("Unable to load shipment information for order details.");
        shipmentInfoUnavailable = true;
      } else {
        const shipmentResult = parseShipmentListResult(shipmentData);
        if (!shipmentResult) {
          console.error("Order shipment list returned an invalid response.");
          shipmentInfoUnavailable = true;
        } else {
          shipments = shipmentResult.items.filter((shipment) => shipment.order_id === order.id);
        }
      }
    } catch {
      console.error("Unable to load shipment information for order details.");
      shipmentInfoUnavailable = true;
    }
  }

  const { data: buyer, error: buyerError } = await supabase
    .from("admin_user_directory")
    .select("email, first_name, last_name")
    .eq("id", order.buyer_id)
    .maybeSingle();
  if (buyerError) console.error("Unable to load the order customer details.", buyerError);

  const { data: requestData, error: requestError } = await supabase.rpc(
    "admin_get_customer_order_requests",
    { p_order_id: id },
  );
  if (requestError) console.error("Unable to load customer cancellation and return requests.", requestError);
  const orderRequests = requestError ? null : parseOrderRequests(requestData);
  if (!requestError && !orderRequests) console.error("Customer order request list returned an invalid response.");

  const addressEntries = getAddressEntries(deliveryAddress);
  const paymentReference = order.paystack_reference;
  const maskedReference = paymentReference
    ? `****${paymentReference.slice(-6)}`
    : "No payment reference recorded";
  const customerName = [buyer?.first_name, buyer?.last_name].filter(Boolean).join(" ");
  const shipmentByVendorId = new Map(shipments.map((shipment) => [shipment.vendor_id, shipment]));
  const canCreateShipments = order.payment_status === "paid"
    && !order.stock_conflict
    && !["cancelled", "refunded", "shipped", "delivered"].includes(order.status);

  return (
    <div className="page-content">
      <div className="page-heading order-detail-heading">
        <div>
          <p className="eyebrow"><Link href="/dashboard/orders">Operations / Orders</Link> / Details</p>
          <h1>Order <code>{order.id.slice(0, 8)}</code></h1>
          <p className="page-description">Order record and suggested operational checks. This page does not change order status.</p>
        </div>
        <span className={`user-status order-status-${order.status}`}>{order.status}</span>
      </div>

      <section aria-labelledby="order-follow-up-title" className="panel order-follow-up">
        <div>
          <p className="eyebrow">Suggested next check</p>
          <h2 id="order-follow-up-title">{getNextCheck(order.status)}</h2>
        </div>
        <p>Guidance is based only on the current recorded status; payment, fulfillment and refund events are not independently verified here.</p>
      </section>
      {getOrderRequestErrorMessage(paramsResult.request_error) ? (
        <p className="error-message" role="alert">{getOrderRequestErrorMessage(paramsResult.request_error)}</p>
      ) : null}
      {paramsResult.request_updated ? (
        <p className="shipment-notice" role="status">
          Request updated. {paramsResult.notification === "pending"
            ? "Its customer email is queued for retry."
            : "The customer email was dispatched."}
        </p>
      ) : null}

      {canManageShipments && order.payment_status === "paid" ? (
        <section aria-labelledby="order-shipment-entry-title" className="panel order-shipment-entry">
          <div>
            <h2 id="order-shipment-entry-title">Create vendor shipments</h2>
            <p>
              {order.stock_conflict
                ? "This paid order has a stock conflict. Resolve it before creating shipments."
                : canCreateShipments
                  ? "Create one shipment per vendor while keeping this parent order intact."
                  : `Shipment creation is unavailable while the order status is ${order.status}.`}
            </p>
          </div>
          {canCreateShipments ? (
            <Link className="btn-primary" href={`/dashboard/shipments/create?order_id=${order.id}`}>
              Configure shipments
            </Link>
          ) : null}
        </section>
      ) : null}

      <div className="order-detail-grid">
        <section aria-labelledby="order-items-title" className="panel order-detail-panel">
          <h2 id="order-items-title">Items ({order.order_items.length})</h2>
          {order.order_items.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Product</th><th>Vendor</th><th>Unit price</th><th>Qty</th><th>Line total</th></tr></thead>
                <tbody>
                  {order.order_items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.product_name}</td>
                      <td>
                        {item.vendor_id
                          ? shipmentByVendorId.get(item.vendor_id)?.vendor_name ?? item.vendor_id.slice(0, 8)
                          : "Unavailable"}
                      </td>
                      <td>{formatAmount(Number(item.unit_price_kobo), order.currency)}</td>
                      <td>{item.quantity}</td>
                      <td>{formatAmount(Number(item.line_total_kobo), order.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p>No item records are attached to this order.</p>}
        </section>

        <section aria-labelledby="order-customer-title" className="panel order-detail-panel">
          <h2 id="order-customer-title">Customer</h2>
          {buyerError ? <p role="alert">Customer details are unavailable.</p> : (
            <dl className="order-detail-list">
              <div><dt>Name</dt><dd>{customerName || "Not recorded"}</dd></div>
              <div><dt>Email</dt><dd>{buyer?.email || "Not recorded"}</dd></div>
            </dl>
          )}
        </section>

        <section aria-labelledby="order-payment-title" className="panel order-detail-panel">
          <h2 id="order-payment-title">Payment and totals</h2>
          <dl className="order-detail-list">
            <div><dt>Order status</dt><dd>{order.status}</dd></div>
            <div><dt>Payment status</dt><dd>{order.payment_status}</dd></div>
            <div><dt>Payment reference</dt><dd>{maskedReference}</dd></div>
            <div><dt>Paid at</dt><dd>{formatDate(order.paid_at)}</dd></div>
            <div><dt>Items subtotal</dt><dd>{formatAmount(Number(order.subtotal_kobo), order.currency)}</dd></div>
            <div><dt>Marketplace commission</dt><dd>{formatAmount(Number(order.commission_kobo), order.currency)}</dd></div>
            <div><dt>Order total</dt><dd><strong>{formatAmount(Number(order.total_kobo), order.currency)}</strong></dd></div>
          </dl>
        </section>

        <section aria-labelledby="order-delivery-title" className="panel order-detail-panel">
          <h2 id="order-delivery-title">Delivery details</h2>
          {!canReadAddress ? (
            <p>Delivery address is restricted for your staff role.</p>
          ) : addressEntries.length ? (
            <dl className="order-detail-list">
              {addressEntries.map(([label, value], index) => (
                <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          ) : <p>No recognized delivery-address fields are recorded.</p>}
        </section>
      </div>

      {canReadShipments ? (
        <section aria-labelledby="vendor-shipments-title" className="panel order-detail-panel">
          <h2 id="vendor-shipments-title">Vendor shipments</h2>
          {shipmentInfoUnavailable ? (
            <p role="alert">Shipment information is unavailable. The order details are still available.</p>
          ) : shipments.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>Tracking number</th>
                    <th>Delivery method</th>
                    <th>Delivery partner</th>
                    <th>Status</th>
                    <th>Delivery fee</th>
                    <th>Last updated</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((shipment) => (
                    <tr key={shipment.id}>
                      <td>{shipment.vendor_name}</td>
                      <td><Link href={`/dashboard/shipments/${shipment.id}`}><code>{shipment.tracking_number}</code></Link></td>
                      <td>{label(shipment.delivery_method)}</td>
                      <td>{shipment.delivery_partner_name ?? "Not assigned"}</td>
                      <td><span className={`user-status shipment-status-${shipment.status}`}>{label(shipment.status)}</span></td>
                      <td>{formatAmount(shipment.delivery_fee_kobo, order.currency)}</td>
                      <td>{formatDate(shipment.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p>No vendor shipments are recorded for this order.</p>}
        </section>
      ) : null}

      <section aria-labelledby="order-requests-title" className="panel order-detail-panel order-requests-panel">
        <h2 id="order-requests-title">Customer cancellations and returns</h2>
        {requestError || !orderRequests ? (
          <p role="alert">
            Customer requests could not be loaded.
            {requestError?.code === "PGRST202" || requestError?.code === "42P01"
              ? " Apply the customer requests and notifications migration."
              : " Check the database connection and retry."}
          </p>
        ) : orderRequests.length ? (
          <div className="order-request-list">
            {orderRequests.map((request) => (
              <article className="order-request-card" key={request.id}>
                <div className="order-request-heading">
                  <div>
                    <strong>{label(request.request_type)} request</strong>
                    <small>Submitted {formatDate(request.created_at)}</small>
                  </div>
                  <span className={`user-status order-status-${request.status}`}>{label(request.status)}</span>
                </div>
                <p>{request.reason}</p>
                {request.items.length ? (
                  <ul>{request.items.map((item) => (
                    <li key={item.order_item_id}>{item.product_name} x {item.quantity}</li>
                  ))}</ul>
                ) : null}
                <p><strong>Refund amount:</strong> {formatAmount(request.refund_amount_kobo, order.currency)}</p>
                {request.resolution_note ? <p><strong>Staff note:</strong> {request.resolution_note}</p> : null}
                {request.refund_reference ? <p><strong>Recorded Paystack refund reference:</strong> {request.refund_reference}</p> : null}

                {request.status !== "rejected" && request.status !== "completed" ? (
                  <form action={updateCustomerOrderRequestAction} className="order-request-action-form">
                    <input name="order_id" type="hidden" value={order.id} />
                    <input name="request_id" type="hidden" value={request.id} />
                    <label>
                      Staff response / note
                      <textarea maxLength={1000} name="note" rows={2} />
                    </label>
                    {request.status === "refund_pending" && canRecordRefunds ? (
                      <>
                        <p>Process this refund manually in Paystack first. Then record its reference here. Return refunds exclude the original delivery fee.</p>
                        <label>
                          Paystack refund reference
                          <input maxLength={120} name="refund_reference" placeholder="Enter the confirmed Paystack refund reference" />
                        </label>
                        <button className="btn-primary" name="action" type="submit" value="refund_recorded">Record refund issued</button>
                      </>
                    ) : null}
                    {request.status === "approved" && request.request_type === "return" && canReceiveReturns ? (
                      <button className="btn-primary" name="action" type="submit" value="items_received">Mark returned items received</button>
                    ) : null}
                    {request.status === "requested" && canReviewRequests ? (
                      <div className="order-request-buttons">
                        <button className="btn-primary" name="action" type="submit" value="approve">Approve request</button>
                        <button className="btn-secondary" name="action" type="submit" value="reject">Reject request</button>
                      </div>
                    ) : null}
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        ) : <p>No cancellation or return requests are recorded for this order.</p>}
      </section>

      <section aria-labelledby="order-record-title" className="panel order-record-panel">
        <h2 id="order-record-title">Record timestamps</h2>
        <dl className="order-detail-list order-record-list">
          <div><dt>Order created</dt><dd>{formatDate(order.created_at)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatDate(order.updated_at)}</dd></div>
        </dl>
      </section>
      <p className="order-queue-note">Order status and payment records are read-only here. Use verified payment and logistics workflows for authoritative updates.</p>
    </div>
  );
}
