import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  allocateMerchantInboundItemAction,
  confirmMerchantInboundChargeAction,
  createMerchantStockTransferAction,
  createWarehouseHubAction,
  receiveMerchantInboundAction,
  receiveMerchantStockTransferAction,
  reviewMerchantSubscriptionAction,
  updateInboundProcessingPricingAction,
  updateMerchantFulfilmentAction,
  updateMerchantInboundItemAction,
} from "./actions";

type JsonRow = Record<string, unknown>;

function rows(value: unknown): JsonRow[] {
  return Array.isArray(value)
    ? value.filter((row): row is JsonRow => typeof row === "object" && row !== null && !Array.isArray(row))
    : [];
}

function rowText(row: JsonRow, key: string, fallback = "—") {
  const value = row[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

const successMessages: Record<string, string> = {
  "hub-created": "Warehouse hub created.",
  "inbound-received": "Inbound shipment received and moved to quality control.",
  "qc-saved": "Inbound quality-control details saved.",
  "stock-allocated": "Accepted stock allocated to the hub.",
  "fulfilment-updated": "Fulfilment status updated.",
  "charge-confirmed": "Inbound processing charge confirmed.",
  "transfer-created": "Stock transfer created.",
  "transfer-received": "Stock transfer marked received.",
  "pricing-updated": "Inbound processing rate updated.",
  "subscription-reviewed": "Merchant subscription review updated.",
};

const errorMessages: Record<string, string> = {
  forbidden: "You do not have permission to perform that operation.",
  "record-unavailable": "The requested warehouse record was not found.",
  "invalid-details": "Check the submitted details and try again.",
  duplicate: "A conflicting warehouse record already exists.",
  "migration-missing": "Warehouse operations are not available. Contact an administrator.",
  "save-failed": "The operation could not be saved. Try again or contact support.",
};

export default async function MerchantWarehousingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requirePermission("warehousing.read");
  const params = await searchParams;
  const canManage = await hasPermission("warehousing.manage");
  const canManagePricing = await hasPermission("warehousing.pricing.manage");
  const supabase = await createClient();
  const [{ data, error }, reviewResult] = await Promise.all([
    supabase.rpc("admin_list_merchant_warehousing"),
    canManage
      ? supabase.rpc("admin_list_merchant_subscription_reviews")
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (error) console.error("Unable to load merchant warehouse operations.", error);
  const result = typeof data === "object" && data !== null && !Array.isArray(data)
    ? data as Record<string, unknown>
    : {};

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Warehousing</p>
          <h1>Merchant Warehousing</h1>
          <p className="page-description">Manage warehouse hubs, inbound stock, fulfilment and hub transfers.</p>
        </div>
      </div>

      {params.success && successMessages[params.success] ? (
        <p className="shipment-notice" role="status">{successMessages[params.success]}</p>
      ) : null}
      {params.error ? (
        <p className="error-message" role="alert">
          {errorMessages[params.error] ?? "The warehouse operation failed. Try again or contact support."}
        </p>
      ) : null}
      {error ? (
        <section className="panel"><p className="collection-message" role="alert">Warehouse operations could not be loaded.</p></section>
      ) : (
        <>
          {canManage ? (
            <section aria-labelledby="merchant-subscription-reviews" className="panel warehouse-operations-panel">
              <div className="panel-heading">
                <h2 id="merchant-subscription-reviews">Merchant subscription approvals</h2>
                <p>Review paid requests. Rejected requests are marked for a full refund.</p>
              </div>
              {reviewResult.error ? (
                <p className="collection-message" role="alert">Subscription reviews could not be loaded. Apply the merchant approval migration first.</p>
              ) : (
                <div className="warehouse-admin-list">
                  {rows(reviewResult.data).map((review) => {
                    const isUpgrade = review.requested_plan_status === "requested";
                    const status = isUpgrade ? "upgrade_requested" : rowText(review, "approval_status");
                    return (
                      <article className="warehouse-admin-row" key={rowText(review, "id")}>
                        <div>
                          <strong>{rowText(review, "vendor_name")} · {isUpgrade ? `${rowText(review, "plan_key")} → ${rowText(review, "requested_plan_key")}` : rowText(review, "plan_key")}</strong>
                          <span>{label(status)} · {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(review.amount_kobo) / 100)}</span>
                        </div>
                        <small>Paid {rowText(review, "last_payment_at")} · Vendor {rowText(review, "vendor_id")}</small>
                        {status === "in_progress" && review.can_renew !== true ? (
                          <small role="status">No reusable card authorization was received; this request cannot be activated for automatic renewal.</small>
                        ) : null}
                        {status === "refund_pending" ? (
                          <span className="user-status user-status-pending">Full refund pending</span>
                        ) : status === "upgrade_requested" ? (
                          <div className="warehouse-admin-controls">
                            <form action={reviewMerchantSubscriptionAction}>
                              <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                              <input name="reviewAction" type="hidden" value="approve_upgrade" />
                              <button className="btn-primary" type="submit">Approve upgrade</button>
                            </form>
                            <form action={reviewMerchantSubscriptionAction}>
                              <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                              <input name="reviewAction" type="hidden" value="reject_upgrade" />
                              <button type="submit">Decline upgrade</button>
                            </form>
                          </div>
                        ) : (
                          <div className="warehouse-admin-controls">
                            {status === "order_received" ? (
                              <form action={reviewMerchantSubscriptionAction}>
                                <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                                <input name="reviewAction" type="hidden" value="start" />
                                <button className="btn-primary" type="submit">Start review</button>
                              </form>
                            ) : null}
                            {status === "in_progress" && review.can_renew === true ? (
                              <>
                                <form action={reviewMerchantSubscriptionAction}>
                                  <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                                  <input name="reviewAction" type="hidden" value="activate" />
                                  <button className="btn-primary" type="submit">Approve and activate</button>
                                </form>
                                <form action={reviewMerchantSubscriptionAction}>
                                  <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                                  <input name="reviewAction" type="hidden" value="reject" />
                                  <button type="submit">Reject and refund</button>
                                </form>
                              </>
                            ) : null}
                            {status === "order_received" ? (
                              <form action={reviewMerchantSubscriptionAction}>
                                <input name="subscriptionId" type="hidden" value={rowText(review, "id")} />
                                <input name="reviewAction" type="hidden" value="reject" />
                                <button type="submit">Reject and refund</button>
                              </form>
                            ) : null}
                          </div>
                        )}
                      </article>
                    );
                  })}
                  {!rows(reviewResult.data).length ? <p className="collection-message">No subscriptions are waiting for review.</p> : null}
                </div>
              )}
            </section>
          ) : null}
          <section className="panel warehouse-operations-panel">
            <div className="panel-heading">
              <h2>Warehouse hubs</h2>
              <p>Active and inactive merchant storage locations.</p>
            </div>
            <div className="warehouse-admin-list">
              {rows(result.hubs).length ? rows(result.hubs).map((hub) => (
                <article className="warehouse-admin-row" key={rowText(hub, "id")}>
                  <div><strong>{rowText(hub, "name")}</strong><span>{rowText(hub, "code")}</span></div>
                  <small>{rowText(hub, "id")}</small>
                  <span className={`user-status ${hub.is_active === true ? "user-status-verified" : "user-status-pending"}`}>
                    {hub.is_active === true ? "Active" : "Inactive"}
                  </span>
                </article>
              )) : <p className="collection-message">No warehouse hubs are configured.</p>}
            </div>
            {canManage ? (
              <form action={createWarehouseHubAction} className="warehouse-admin-form">
                <h3>Add a warehouse hub</h3>
                <label>Hub code<input autoCapitalize="characters" maxLength={40} name="code" placeholder="NG-EDO-01" required /></label>
                <label>Hub name<input maxLength={160} name="name" placeholder="SpaciMore Benin City Hub" required /></label>
                <label className="warehouse-address-field">Full address<textarea maxLength={500} name="address" placeholder="Street, city, state" required /></label>
                <button className="btn-primary" type="submit">Add hub</button>
              </form>
            ) : null}
          </section>

          <section className="panel warehouse-operations-panel">
            <div className="panel-heading"><h2>Merchants by operational tier</h2></div>
            <div className="warehouse-admin-list">
              {rows(result.merchants).length ? rows(result.merchants).map((merchant, index) => (
                <article className="warehouse-admin-row" key={`${rowText(merchant, "vendor_id")}-${index}`}>
                  <div><strong>{rowText(merchant, "plan_key")}</strong><span>{rowText(merchant, "status")}</span></div>
                  <small>{rowText(merchant, "vendor_id")}</small>
                </article>
              )) : <p className="collection-message">No active merchant subscriptions.</p>}
            </div>
          </section>

          {canManage || canManagePricing ? (
            <section className="panel warehouse-operations-panel">
              <div className="panel-heading"><h2>Operational controls</h2></div>
              <div className="warehouse-admin-controls">
                {canManage ? (
                  <>
                    <form action={receiveMerchantInboundAction} className="warehouse-admin-form">
                      <h3>Receive inbound shipment</h3>
                      <label>Inbound shipment UUID<input name="inboundId" required /></label>
                      <label>Verified weight (kg)<input name="verifiedWeight" min="0" max="100000" step="0.001" type="number" required /></label>
                      <button className="btn-primary" type="submit">Receive and start QC</button>
                    </form>
                    <form action={updateMerchantInboundItemAction} className="warehouse-admin-form">
                      <h3>Record QC and barcode</h3>
                      <label>Inbound item UUID<input name="itemId" required /></label>
                      <label>Received<input min="0" name="received" type="number" required /></label>
                      <label>Accepted<input min="0" name="accepted" type="number" required /></label>
                      <label>Rejected<input min="0" name="rejected" type="number" required /></label>
                      <label>Damaged<input min="0" name="damaged" type="number" required /></label>
                      <label>Barcode or SKU label<input maxLength={120} name="barcode" /></label>
                      <label>QC notes<textarea maxLength={1000} name="notes" /></label>
                      <button className="btn-primary" type="submit">Save QC</button>
                    </form>
                    <form action={allocateMerchantInboundItemAction} className="warehouse-admin-form">
                      <h3>Allocate accepted stock</h3>
                      <label>Inbound item UUID<input name="itemId" required /></label>
                      <label>Destination hub UUID<input name="hubId" required /></label>
                      <button className="btn-primary" type="submit">Allocate inventory</button>
                    </form>
                    <form action={confirmMerchantInboundChargeAction} className="warehouse-admin-form">
                      <h3>Confirm inbound charge</h3>
                      <label>Inbound shipment UUID<input name="inboundId" required /></label>
                      <button className="btn-primary" type="submit">Confirm charge</button>
                    </form>
                    <form action={updateMerchantFulfilmentAction} className="warehouse-admin-form">
                      <h3>Update fulfilment status</h3>
                      <label>Fulfilment job UUID<input name="jobId" required /></label>
                      <label>Status
                        <select defaultValue="picking" name="status">
                          {["awaiting_picking", "picking", "packed", "ready_for_dispatch", "dispatched", "completed", "cancelled"].map((status) => (
                            <option key={status} value={status}>{label(status)}</option>
                          ))}
                        </select>
                      </label>
                      <label>Processing note<input maxLength={500} name="description" /></label>
                      <button className="btn-primary" type="submit">Update status</button>
                    </form>
                    <form action={createMerchantStockTransferAction} className="warehouse-admin-form">
                      <h3>Create stock transfer</h3>
                      <label>Merchant vendor UUID<input name="vendorId" required /></label>
                      <label>Source hub UUID<input name="sourceHubId" required /></label>
                      <label>Destination hub UUID<input name="destinationHubId" required /></label>
                      <label>Items JSON<textarea name="items" placeholder={'[{"inventory_id":"...","quantity":10}]'} required /></label>
                      <button className="btn-primary" type="submit">Create transfer</button>
                    </form>
                    <form action={receiveMerchantStockTransferAction} className="warehouse-admin-form">
                      <h3>Receive stock transfer</h3>
                      <label>Transfer UUID<input name="transferId" required /></label>
                      <button className="btn-primary" type="submit">Confirm receipt</button>
                    </form>
                  </>
                ) : null}
                {canManagePricing ? (
                  <form action={updateInboundProcessingPricingAction} className="warehouse-admin-form">
                    <h3>Inbound processing rate</h3>
                    <label>NGN per kg<input name="rateNaira" placeholder="1980.00" type="text" required /></label>
                    <button className="btn-primary" type="submit">Save rate</button>
                  </form>
                ) : null}
              </div>
            </section>
          ) : null}

          <section className="panel warehouse-operations-panel">
            <div className="panel-heading"><h2>Inbound shipments</h2></div>
            <div className="warehouse-admin-list">
              {rows(result.inbound).length ? rows(result.inbound).map((inbound) => (
                <article className="warehouse-admin-row" key={rowText(inbound, "id")}>
                  <div><strong>{rowText(inbound, "reference_number")}</strong><span>{label(rowText(inbound, "status"))}</span></div>
                  <small>ID: {rowText(inbound, "id")} · Merchant: {rowText(inbound, "vendor_id")}</small>
                  <small>Declared: {rowText(inbound, "declared_weight_kg")} kg · Verified: {rowText(inbound, "verified_weight_kg", "Pending")} kg</small>
                </article>
              )) : <p className="collection-message">No inbound shipments.</p>}
            </div>
          </section>

          <section className="panel warehouse-operations-panel">
            <div className="panel-heading"><h2>Fulfilment jobs</h2></div>
            <div className="warehouse-admin-list">
              {rows(result.fulfilment).length ? rows(result.fulfilment).map((job) => (
                <article className="warehouse-admin-row" key={rowText(job, "id")}>
                  <div><strong>Order #{rowText(job, "order_id").slice(0, 8).toUpperCase()}</strong><span>{label(rowText(job, "status"))}</span></div>
                  <small>Job: {rowText(job, "id")} · Merchant: {rowText(job, "vendor_id")}</small>
                </article>
              )) : <p className="collection-message">No fulfilment jobs.</p>}
            </div>
          </section>

          <section className="panel warehouse-operations-panel">
            <div className="panel-heading"><h2>Stock transfers</h2></div>
            <div className="warehouse-admin-list">
              {rows(result.transfers).length ? rows(result.transfers).map((transfer) => (
                <article className="warehouse-admin-row" key={rowText(transfer, "id")}>
                  <div><strong>{rowText(transfer, "reference_number")}</strong><span>{label(rowText(transfer, "status"))}</span></div>
                  <small>ID: {rowText(transfer, "id")} · Merchant: {rowText(transfer, "vendor_id")}</small>
                </article>
              )) : <p className="collection-message">No stock transfers.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
