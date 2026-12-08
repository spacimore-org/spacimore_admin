import Link from "next/link";
import { notFound } from "next/navigation";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { parseShipmentListResult, type ShipmentListItem } from "@/lib/shipments";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("orders.read");
  const [canReadAddress, canReadShipments, canManageShipments] = await Promise.all([
    hasPermission("orders.address.read"),
    hasPermission("shipments.read"),
    hasPermission("shipments.manage"),
  ]);
  const { id } = await params;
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

  const addressEntries = getAddressEntries(deliveryAddress);
  const paymentReference = order.paystack_reference;
  const maskedReference = paymentReference
    ? `••••${paymentReference.slice(-6)}`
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
