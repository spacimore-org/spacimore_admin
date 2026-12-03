import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { deliveryMethods, parseShipmentListResult, shipmentStatuses } from "@/lib/shipments";

const pageSize = 25;

function isShipmentStatus(value: string | undefined) {
  return shipmentStatuses.find((status) => status === value) ?? null;
}

function isDeliveryMethod(value: string | undefined) {
  return deliveryMethods.find((method) => method === value) ?? null;
}

function pageHref(page: number, search: string, status: string | null, method: string | null) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (status) params.set("status", status);
  if (method) params.set("method", method);
  params.set("page", String(page));
  return `/dashboard/shipments?${params.toString()}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value)) + " UTC";
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; method?: string; page?: string; created?: string; error?: string }>;
}) {
  await requirePermission("shipments.read");
  const params = await searchParams;
  const search = params.q?.trim().slice(0, 100) ?? "";
  const status = isShipmentStatus(params.status);
  const method = isDeliveryMethod(params.method);
  const parsedPage = Number(params.page);
  let page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 100000) : 1;
  const createdCount = Number(params.created);
  const supabase = await createClient();
  let { data, error } = await supabase.rpc("admin_list_shipments", {
    p_search: search || null,
    p_status: status,
    p_delivery_method: method,
    p_page: page,
    p_page_size: pageSize,
  });
  if (error) console.error("Unable to load shipment list.", error);
  let result = error ? null : parseShipmentListResult(data);
  if (!error && !result) console.error("Shipment list returned an invalid response.");
  let pageCount = result ? Math.max(1, Math.ceil(result.total_count / pageSize)) : 1;
  if (result && page > pageCount) {
    page = pageCount;
    ({ data, error } = await supabase.rpc("admin_list_shipments", {
      p_search: search || null,
      p_status: status,
      p_delivery_method: method,
      p_page: page,
      p_page_size: pageSize,
    }));
    if (error) console.error("Unable to load the last shipment page.", error);
    result = error ? null : parseShipmentListResult(data);
    if (!error && !result) console.error("Shipment list returned an invalid response.");
    pageCount = result ? Math.max(1, Math.ceil(result.total_count / pageSize)) : 1;
  }
  const listUnavailable = error?.code === "PGRST202" || error?.code === "PGRST205" || error?.code === "42P01";

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Shipments</p>
          <h1>Shipment queue</h1>
          <p className="page-description">Manage vendor-specific shipments without changing the parent order status.</p>
        </div>
        <Link className="btn-primary" href="/dashboard/orders">Create from paid order</Link>
      </div>

      {params.error === "invalid-update" ? <p className="error-message" role="alert">The shipment update request was invalid.</p> : null}
      {Number.isSafeInteger(createdCount) && createdCount >= 0 ? (
        <p className="shipment-notice" role="status">
          {createdCount
            ? `Created ${createdCount} shipment${createdCount === 1 ? "" : "s"}. Existing vendor shipments were left unchanged.`
            : "No new shipments were needed; existing shipments were kept unchanged."}
        </p>
      ) : null}

      <form action="/dashboard/shipments" className="shipment-filter-form" role="search">
        <label>
          Search tracking number, vendor or parent order
          <input defaultValue={search} maxLength={100} name="q" type="search" />
        </label>
        <label>
          Status
          <select defaultValue={status ?? ""} name="status">
            <option value="">All statuses</option>
            {shipmentStatuses.map((value) => <option key={value} value={value}>{label(value)}</option>)}
          </select>
        </label>
        <label>
          Delivery method
          <select defaultValue={method ?? ""} name="method">
            <option value="">All methods</option>
            {deliveryMethods.map((value) => <option key={value} value={value}>{label(value)}</option>)}
          </select>
        </label>
        <button className="btn-primary" type="submit">Apply filters</button>
      </form>

      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Tracking number</th>
                <th>Parent order</th>
                <th>Vendor</th>
                <th>Delivery method</th>
                <th>Delivery partner</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {error || !result ? (
                <tr>
                  <td className="collection-message" colSpan={7} role="alert">
                    {listUnavailable
                      ? "Shipment data is not available. Apply the shipment management migration to the configured Supabase project."
                      : "Shipments could not be loaded. Check the connection and try again."}
                  </td>
                </tr>
              ) : result.items.length ? result.items.map((shipment) => (
                <tr key={shipment.id}>
                  <td><Link href={`/dashboard/shipments/${shipment.id}`}><code>{shipment.tracking_number}</code></Link></td>
                  <td><Link href={`/dashboard/orders/${shipment.order_id}`}><code>{shipment.order_id.slice(0, 8)}</code></Link></td>
                  <td>{shipment.vendor_name}<small className="shipment-subtext">{shipment.seller_type}</small></td>
                  <td>{label(shipment.delivery_method)}</td>
                  <td>{shipment.delivery_partner_name ?? "Not assigned"}</td>
                  <td><span className={`user-status shipment-status-${shipment.status}`}>{label(shipment.status)}</span></td>
                  <td>{formatDate(shipment.created_at)}</td>
                </tr>
              )) : (
                <tr><td className="collection-message" colSpan={7}>No shipments match the selected filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {result ? (
          <div className="shipment-pagination">
            <p>{result.total_count.toLocaleString()} shipments · Page {page} of {pageCount}</p>
            <div>
              {page > 1 ? <Link className="btn-secondary" href={pageHref(page - 1, search, status, method)}>Previous</Link> : null}
              {page < pageCount ? <Link className="btn-secondary" href={pageHref(page + 1, search, status, method)}>Next</Link> : null}
            </div>
          </div>
        ) : null}
      </section>
      <p className="order-queue-note">Shipment addresses and operational notes are available only to super admins and operations staff. No courier tracking is integrated.</p>
    </div>
  );
}
