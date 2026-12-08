import Link from "next/link";
import { notFound } from "next/navigation";
import { createShipmentsAction } from "@/app/dashboard/(marketplace)/shipments/actions";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { parseOrderShipmentPlan } from "@/lib/shipments";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

function getErrorMessage(error: string | undefined) {
  switch (error) {
    case "forbidden": return "You do not have permission to create shipments.";
    case "order-unavailable": return "The parent order could not be found.";
    case "order-not-ready": return "This order is not eligible. Verify payment and resolve stock conflicts or existing order status first.";
    case "invalid-plan": return "Each vendor needs one valid delivery method, fee, and optional partner.";
    case "save-failed": return "Shipment creation failed. Check the shipment migration and retry.";
    default: return null;
  }
}

export default async function CreateShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string; error?: string }>;
}) {
  await requirePermission("shipments.manage");
  const { order_id: orderId, error: errorKey } = await searchParams;
  if (!orderId || !uuidPattern.test(orderId)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_order_shipment_plan", { p_order_id: orderId });
  if (error) console.error("Unable to load the order shipment plan.", error);
  const plan = error ? null : parseOrderShipmentPlan(data);
  if (!error && !plan) console.error("Order shipment plan returned an invalid response.");
  const missingSchema = error?.code === "PGRST202" || error?.code === "PGRST205" || error?.code === "42P01";
  const errorMessage = getErrorMessage(errorKey);
  const canCreate = plan?.order.can_create === true && plan.unassigned_item_count === 0;
  const pendingVendorCount = plan?.vendors.filter((vendor) => !vendor.shipment_id).length ?? 0;

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><Link href="/dashboard/shipments">Operations / Shipments</Link> / Create</p>
          <h1>Configure vendor shipments</h1>
          <p className="page-description">The parent order remains unchanged. Each vendor receives one independently managed shipment.</p>
        </div>
      </div>

      {errorMessage ? <p className="error-message" role="alert">{errorMessage}</p> : null}
      {error || !plan ? (
        <section className="panel shipment-plan-card" role="alert">
          <h2>Shipment plan unavailable</h2>
          <p>{missingSchema
            ? "Apply the shipment management migration to the configured Supabase project before creating shipments."
            : "The order shipment plan could not be loaded. Check the connection and try again."}</p>
          <Link className="btn-secondary" href={`/dashboard/orders/${orderId}`}>Back to order</Link>
        </section>
      ) : (
        <>
          <section className="panel shipment-plan-card">
            <h2>Parent order <code>{plan.order.id.slice(0, 8)}</code></h2>
            <dl className="shipment-plan-meta">
              <div><dt>Payment status</dt><dd>{plan.order.payment_status}</dd></div>
              <div><dt>Order status</dt><dd>{plan.order.status}</dd></div>
              <div><dt>Placed</dt><dd>{formatDate(plan.order.created_at)}</dd></div>
              <div><dt>Vendor groups</dt><dd>{plan.vendors.length}</dd></div>
            </dl>
            <p className="order-queue-note">
              Delivery fees are recorded per shipment and are not added to or settled through the existing order total.
            </p>
          </section>

          {!plan.order.can_create ? (
            <p className="error-message" role="alert">
              Shipments can be created only for eligible paid orders. Stock conflicts and cancelled, refunded, shipped, or delivered parent orders require review.
            </p>
          ) : null}
          {plan.unassigned_item_count > 0 ? (
            <p className="error-message" role="alert">
              {plan.unassigned_item_count} order item(s) have no vendor assignment. Resolve this data issue before creating shipments.
            </p>
          ) : null}
          {plan.vendors.length === 0 ? <p className="shipment-notice">This order has no vendor groups to fulfil.</p> : null}

          {plan.vendors.map((vendor) => (
            <section className="panel shipment-plan-card" key={vendor.vendor_id}>
              <div className="shipment-plan-heading">
                <div>
                  <h2>{vendor.vendor_name}</h2>
                  <p>{vendor.seller_type} · {vendor.item_count} item{vendor.item_count === 1 ? "" : "s"}</p>
                </div>
                {vendor.shipment_id ? (
                  <Link className="btn-secondary" href={`/dashboard/shipments/${vendor.shipment_id}`}>
                    Existing shipment: {vendor.shipment_status?.replaceAll("_", " ")}
                  </Link>
                ) : <span className="shipment-status-awaiting_vendor user-status">Not created</span>}
              </div>
              <ul className="shipment-plan-items">
                {vendor.items.map((item, index) => (
                  <li key={`${vendor.vendor_id}-${item.product_name}-${index}`}>{item.product_name} × {item.quantity}</li>
                ))}
              </ul>
            </section>
          ))}

          {pendingVendorCount > 0 ? (
            <form action={createShipmentsAction} className="shipment-create-form">
              <input name="order_id" type="hidden" value={plan.order.id} />
              {plan.vendors.map((vendor) => vendor.shipment_id ? (
                <fieldset className="shipment-existing-plan" key={vendor.vendor_id}>
                  <input name={`delivery_method_${vendor.vendor_id}`} type="hidden" value="vendor" />
                  <input name={`delivery_fee_kobo_${vendor.vendor_id}`} type="hidden" value="0" />
                  <input name={`delivery_partner_id_${vendor.vendor_id}`} type="hidden" value="" />
                </fieldset>
              ) : (
                <fieldset className="panel shipment-plan-card" key={vendor.vendor_id}>
                  <legend>{vendor.vendor_name} delivery plan</legend>
                  <div className="shipment-form-grid">
                    <label>
                      Delivery method
                      <select name={`delivery_method_${vendor.vendor_id}`} defaultValue="vendor">
                        <option value="vendor">Vendor-managed</option>
                        <option value="spacimore">Spacimore dispatch</option>
                        <option value="third_party">Third-party logistics</option>
                      </select>
                    </label>
                    <label>
                      Delivery partner (optional)
                      <select name={`delivery_partner_id_${vendor.vendor_id}`} defaultValue="">
                        <option value="">Not assigned</option>
                        {plan.delivery_partners.map((partner) => (
                          <option key={partner.id} value={partner.id}>{partner.company_name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Delivery fee record (kobo)
                      <input
                        defaultValue="0"
                        min="0"
                        max={Number.MAX_SAFE_INTEGER}
                        name={`delivery_fee_kobo_${vendor.vendor_id}`}
                        step="1"
                        type="number"
                      />
                    </label>
                  </div>
                  <p className="order-queue-note">A delivery partner is required before dispatch is actually assigned; no courier is contacted here.</p>
                </fieldset>
              ))}
              <button className="btn-primary" disabled={!canCreate || pendingVendorCount === 0} type="submit">
                Create {pendingVendorCount} vendor shipment{pendingVendorCount === 1 ? "" : "s"}
              </button>
              <p className="order-queue-note">Repeated submissions are safe: existing shipments are not duplicated or overwritten.</p>
            </form>
          ) : null}
        </>
      )}
    </div>
  );
}
