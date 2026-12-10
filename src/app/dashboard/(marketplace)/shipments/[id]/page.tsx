import Link from "next/link";
import { notFound } from "next/navigation";
import {
  updateShipmentDetailsAction,
  updateShipmentStatusAction,
  updateShipmentTrackingAction,
} from "@/app/dashboard/(marketplace)/shipments/actions";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  getShipmentStatusTransitions,
  parseDeliveryPartners,
  parseShipmentDetail,
} from "@/lib/shipments";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const addressLabels: Record<string, string> = {
  address: "Address",
  full_name: "Recipient",
  name: "Recipient",
  first_name: "First name",
  last_name: "Last name",
  phone: "Phone",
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
    .map(([key, value]) => [addressLabels[key], String(value).slice(0, 300)] as const);
}

function getPickupAddress(address: unknown) {
  if (!address || typeof address !== "object" || Array.isArray(address)) return "";
  const value = "address" in address ? address.address : null;
  return typeof value === "string" ? value : "";
}

function formatAmount(amountKobo: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amountKobo / 100);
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

function getErrorMessage(error: string | undefined) {
  switch (error) {
    case "forbidden": return "You do not have permission to change this shipment.";
    case "shipment-unavailable": return "The shipment could not be found.";
    case "invalid-transition": return "That status transition is not allowed. Refresh and choose a valid next status.";
    case "invalid-details": return "The delivery details are invalid or can no longer be changed at this shipment stage.";
    case "invalid-tracking": return "Enter a carrier tracking number up to 120 characters and an optional HTTPS tracking URL up to 2,048 characters.";
    case "tracking-migration-missing": return "Carrier tracking cannot be saved until the operations fulfillment migration is applied to Supabase.";
    case "update-failed": return "The shipment update failed. Check the migration status and retry.";
    default: return null;
  }
}

export default async function ShipmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; updated?: string; "details-saved"?: string; "tracking-saved"?: string }>;
}) {
  await requirePermission("shipments.read");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_shipment", { p_shipment_id: id });
  if (error) console.error("Unable to load shipment details.", error);
  const shipment = error ? null : parseShipmentDetail(data);
  if (!error && !shipment) console.error("Shipment detail returned an invalid response.");
  if (!shipment && error?.code === "P0002") notFound();

  const [canManage, canReadAddresses] = await Promise.all([
    hasPermission("shipments.manage"),
    hasPermission("shipments.address.read"),
  ]);
  const paramsResult = await searchParams;
  const partnersResult = canManage
    ? await supabase.rpc("admin_list_delivery_partners")
    : { data: [], error: null };
  if (partnersResult.error) console.error("Unable to load delivery partner choices.", partnersResult.error);
  const partners = partnersResult.error ? null : parseDeliveryPartners(partnersResult.data);
  if (!partnersResult.error && !partners) console.error("Delivery partner list returned an invalid response.");
  const statusTransitions = shipment ? getShipmentStatusTransitions(shipment.status) : [];
  const canEditDetails = canManage && ["awaiting_vendor", "ready_for_pickup", "assigned"].includes(shipment?.status ?? "");

  return (
    <div className="page-content">
      {!shipment ? (
        <section className="panel shipment-plan-card" role="alert">
          <p className="eyebrow">Operations / Shipments</p>
          <h1>Shipment details unavailable</h1>
          <p>{error?.code === "PGRST202" || error?.code === "PGRST205" || error?.code === "42P01"
            ? "Apply the shipment management migration to the configured Supabase project."
            : "Shipment details could not be loaded. Check the connection and try again."}</p>
          <Link className="btn-secondary" href="/dashboard/shipments">Back to shipments</Link>
        </section>
      ) : (
        <>
          <div className="page-heading order-detail-heading">
            <div>
              <p className="eyebrow"><Link href="/dashboard/shipments">Operations / Shipments</Link> / Details</p>
              <h1><code>{shipment.tracking_number}</code></h1>
              <p className="page-description">
                Shipment for order <Link href={`/dashboard/orders/${shipment.order_id}`}><code>{shipment.order_id.slice(0, 8)}</code></Link>
                {" · "}{shipment.vendor_name} ({shipment.seller_type})
              </p>
            </div>
            <span className={`user-status shipment-status-${shipment.status}`}>{label(shipment.status)}</span>
          </div>

          {getErrorMessage(paramsResult.error) ? (
            <p className="error-message" role="alert">{getErrorMessage(paramsResult.error)}</p>
          ) : null}
          {paramsResult.updated ? <p className="shipment-notice" role="status">Shipment status updated and recorded in its history.</p> : null}
          {paramsResult["details-saved"] ? <p className="shipment-notice" role="status">Shipment delivery details saved.</p> : null}
          {paramsResult["tracking-saved"] ? <p className="shipment-notice" role="status">Carrier tracking details saved.</p> : null}

          <div className="shipment-detail-grid">
            <section className="panel shipment-detail-panel">
              <h2>Shipment information</h2>
              <dl className="order-detail-list">
                <div><dt>Parent order status</dt><dd>{shipment.order_status}</dd></div>
                <div><dt>Payment status</dt><dd>{shipment.payment_status}</dd></div>
                <div><dt>Delivery method</dt><dd>{label(shipment.delivery_method)}</dd></div>
                <div><dt>Delivery partner</dt><dd>{shipment.delivery_partner_name ?? "Not assigned"}</dd></div>
                <div><dt>Delivery fee record</dt><dd>{formatAmount(shipment.delivery_fee_kobo)}</dd></div>
                <div><dt>Estimated delivery</dt><dd>{shipment.estimated_delivery_date ?? "Not recorded"}</dd></div>
                <div><dt>Created</dt><dd>{formatDate(shipment.created_at)}</dd></div>
                <div><dt>Last updated</dt><dd>{formatDate(shipment.updated_at)}</dd></div>
                <div><dt>Delivered at</dt><dd>{formatDate(shipment.delivered_at)}</dd></div>
              </dl>
              <p className="order-queue-note">The recorded delivery fee is not added to the existing paid order total.</p>
            </section>

            <section className="panel shipment-detail-panel">
              <h2>Delivery addresses</h2>
              {!canReadAddresses ? (
                <p>Addresses are restricted to operations staff and super admins.</p>
              ) : (
                <>
                  <h3>Pickup address</h3>
                  {getAddressEntries(shipment.pickup_address).length ? (
                    <dl className="order-detail-list">
                      {getAddressEntries(shipment.pickup_address).map(([field, value], index) => (
                        <div key={`${field}-${index}`}><dt>{field}</dt><dd>{value}</dd></div>
                      ))}
                    </dl>
                  ) : <p>Not recorded.</p>}
                  <h3>Delivery address</h3>
                  {getAddressEntries(shipment.delivery_address).length ? (
                    <dl className="order-detail-list">
                      {getAddressEntries(shipment.delivery_address).map(([field, value], index) => (
                        <div key={`${field}-${index}`}><dt>{field}</dt><dd>{value}</dd></div>
                      ))}
                    </dl>
                  ) : <p>Not recorded.</p>}
                </>
              )}
            </section>

            <section className="panel shipment-detail-panel">
              <h2>Carrier tracking</h2>
              {canManage && !["delivered", "returned"].includes(shipment.status) ? (
                <form action={updateShipmentTrackingAction} className="shipment-action-form">
                  <input name="shipment_id" type="hidden" value={shipment.id} />
                  <label>
                    Carrier tracking number (optional)
                    <input
                      defaultValue={shipment.carrier_tracking_number ?? ""}
                      maxLength={120}
                      name="carrier_tracking_number"
                      placeholder="Enter the carrier-provided number"
                    />
                  </label>
                  <label>
                    Carrier tracking URL (optional)
                    <input
                      defaultValue={shipment.tracking_url ?? ""}
                      maxLength={2048}
                      name="tracking_url"
                      placeholder="https://carrier.example/track/..."
                      type="url"
                    />
                  </label>
                  <p className="order-queue-note">Use tracking details supplied by the carrier. The shopper can view these from their order details.</p>
                  <button className="btn-primary" type="submit">Save carrier tracking</button>
                </form>
              ) : (
                <dl className="order-detail-list">
                  <div>
                    <dt>Tracking number</dt>
                    <dd>{shipment.carrier_tracking_number ?? "Not recorded"}</dd>
                  </div>
                  <div>
                    <dt>Tracking URL</dt>
                    <dd>{shipment.tracking_url
                      ? <a href={shipment.tracking_url} rel="noopener noreferrer" target="_blank">{shipment.tracking_url}</a>
                      : "Not recorded"}
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            <section className="panel shipment-detail-panel">
              <h2>Shipment items ({shipment.items.length})</h2>
              {shipment.items.length ? (
                <ul className="shipment-plan-items">
                  {shipment.items.map((item) => (
                    <li key={item.order_item_id}>{item.product_name} × {item.quantity}</li>
                  ))}
                </ul>
              ) : <p>No order items are attached to this shipment.</p>}
            </section>

            {canManage ? (
              <section className="panel shipment-detail-panel">
                <h2>Update shipment status</h2>
                {statusTransitions.length ? (
                  <form action={updateShipmentStatusAction} className="shipment-action-form">
                    <input name="shipment_id" type="hidden" value={shipment.id} />
                    <label>
                      Next status
                      <select defaultValue={statusTransitions[0]} name="status">
                        {statusTransitions.map((status) => <option key={status} value={status}>{label(status)}</option>)}
                      </select>
                    </label>
                    <label>
                      Operational note (optional)
                      <textarea maxLength={500} name="description" rows={3} />
                    </label>
                    <p className="order-queue-note">Record only updates confirmed by an authorized person; no courier status is fetched or simulated.</p>
                    <button className="btn-primary" type="submit">Record status change</button>
                  </form>
                ) : <p>This shipment is in a terminal status and has no valid next status.</p>}
              </section>
            ) : null}

            {canEditDetails ? (
              <section className="panel shipment-detail-panel shipment-detail-wide">
                <h2>Delivery method and pickup details</h2>
                <form action={updateShipmentDetailsAction} className="shipment-action-form">
                  <input name="shipment_id" type="hidden" value={shipment.id} />
                  <div className="shipment-form-grid">
                    <label>
                      Delivery method
                      <select defaultValue={shipment.delivery_method} name="delivery_method">
                        <option value="vendor">Vendor-managed</option>
                        <option value="spacimore">Spacimore dispatch</option>
                        <option value="third_party">Third-party logistics</option>
                      </select>
                    </label>
                    <label>
                      Delivery partner
                      <select defaultValue={shipment.delivery_partner_id ?? ""} name="delivery_partner_id">
                        <option value="">Not assigned</option>
                        {(partners ?? [])
                          .filter((partner) => partner.is_active || partner.id === shipment.delivery_partner_id)
                          .map((partner) => <option key={partner.id} value={partner.id}>{partner.company_name}{partner.is_active ? "" : " (inactive)"}</option>)}
                      </select>
                    </label>
                    <label>
                      Delivery fee record (kobo)
                      <input
                        defaultValue={shipment.delivery_fee_kobo}
                        min="0"
                        max={Number.MAX_SAFE_INTEGER}
                        name="delivery_fee_kobo"
                        step="1"
                        type="number"
                      />
                    </label>
                    <label>
                      Estimated delivery date
                      <input defaultValue={shipment.estimated_delivery_date ?? ""} name="estimated_delivery_date" type="date" />
                    </label>
                  </div>
                  {canReadAddresses ? (
                    <label>
                      Vendor pickup address (optional)
                      <textarea defaultValue={getPickupAddress(shipment.pickup_address)} maxLength={1000} name="pickup_address" rows={3} />
                    </label>
                  ) : null}
                  {partnersResult.error || !partners ? (
                    <p className="error-message" role="alert">Delivery partner choices could not be loaded; retry after resolving the database error.</p>
                  ) : null}
                  <p className="order-queue-note">These details can be edited only before pickup. Selecting a partner does not contact or assign a courier.</p>
                  <button className="btn-primary" disabled={partnersResult.error !== null || !partners} type="submit">Save delivery details</button>
                </form>
              </section>
            ) : null}
          </div>

          <section className="panel shipment-detail-panel shipment-history-panel">
            <h2>Status history</h2>
            {shipment.events.length ? (
              <ol className="shipment-history">
                {shipment.events.map((event) => (
                  <li key={event.id}>
                    <span className={`user-status shipment-status-${event.status}`}>{label(event.status)}</span>
                    <p>{event.description}</p>
                    <small>{formatDate(event.created_at)} · Actor {event.created_by ? event.created_by.slice(0, 8) : "account removed"}</small>
                  </li>
                ))}
              </ol>
            ) : <p>No status events are recorded.</p>}
          </section>

          {shipment.audit_history.length ? (
            <section className="panel shipment-detail-panel shipment-history-panel">
              <h2>Admin audit history</h2>
              <ol className="shipment-history">
                {shipment.audit_history.map((event, index) => (
                  <li key={`${event.action}-${event.created_at}-${index}`}>
                    <strong>{label(event.action)}</strong>
                    <p>{event.actor_email ?? "Admin account"} · {JSON.stringify(event.details)}</p>
                    <small>{formatDate(event.created_at)}</small>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <p className="order-queue-note">
            Parent order status remains read-only. Shipment tracking numbers identify Spacimore records only; they are not carrier-confirmed tracking numbers.
          </p>
        </>
      )}
    </div>
  );
}
