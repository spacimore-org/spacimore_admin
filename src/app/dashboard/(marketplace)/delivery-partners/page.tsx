import Link from "next/link";
import { saveDeliveryPartnerAction } from "@/app/dashboard/(marketplace)/delivery-partners/actions";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { parseDeliveryPartners } from "@/lib/shipments";

function getErrorMessage(error: string | undefined) {
  switch (error) {
    case "forbidden": return "You do not have permission to manage delivery partners.";
    case "invalid": return "Enter valid company, contact, phone, email and service coverage details.";
    case "save-failed": return "Delivery partner details could not be saved. Check the shipment migration and retry.";
    default: return null;
  }
}

export default async function DeliveryPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  await requirePermission("delivery_partners.manage");
  const params = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_delivery_partners");
  if (error) console.error("Unable to load delivery partners.", error);
  const partners = error ? null : parseDeliveryPartners(data);
  if (!error && !partners) console.error("Delivery partner list returned an invalid response.");
  const unavailable = error?.code === "PGRST202" || error?.code === "PGRST205" || error?.code === "42P01";

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations / Delivery partners</p>
          <h1>Delivery partners</h1>
          <p className="page-description">Maintain partner contacts and service coverage. No courier APIs are connected.</p>
        </div>
        <Link className="btn-secondary" href="/dashboard/shipments">Back to shipments</Link>
      </div>

      {getErrorMessage(params.error) ? <p className="error-message" role="alert">{getErrorMessage(params.error)}</p> : null}
      {params.saved ? <p className="shipment-notice" role="status">Delivery partner details saved.</p> : null}

      <section className="panel shipment-detail-panel shipment-partner-create">
        <h2>Add delivery partner</h2>
        <form action={saveDeliveryPartnerAction} className="shipment-action-form">
          <div className="shipment-form-grid">
            <label>Company name<input maxLength={120} name="company_name" required /></label>
            <label>Contact person<input maxLength={120} name="contact_person" required /></label>
            <label>Phone<input autoComplete="tel" maxLength={32} name="phone" required /></label>
            <label>Email (optional)<input autoComplete="email" maxLength={254} name="email" type="email" /></label>
            <label>Service coverage<textarea maxLength={1000} name="service_coverage" required rows={2} /></label>
            <label>
              Status
              <select defaultValue="true" name="is_active">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
          <button className="btn-primary" type="submit">Add partner</button>
        </form>
      </section>

      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Company</th><th>Contact person</th><th>Phone</th><th>Email</th><th>Service coverage</th><th>Status</th><th>Save</th></tr>
            </thead>
            <tbody>
              {error || !partners ? (
                <tr>
                  <td className="collection-message" colSpan={7} role="alert">
                    {unavailable
                      ? "Delivery partners are not available. Apply the shipment management migration to the configured Supabase project."
                      : "Delivery partner records could not be loaded. Check the connection and try again."}
                  </td>
                </tr>
              ) : partners.length ? partners.map((partner) => {
                const formId = `partner-${partner.id}`;
                return (
                  <tr key={partner.id}>
                    <td>
                      <form action={saveDeliveryPartnerAction} id={formId}>
                        <input name="partner_id" type="hidden" value={partner.id} />
                      </form>
                      <input aria-label="Company name" form={formId} maxLength={120} name="company_name" required defaultValue={partner.company_name} />
                    </td>
                    <td><input aria-label="Contact person" form={formId} maxLength={120} name="contact_person" required defaultValue={partner.contact_person} /></td>
                    <td><input aria-label="Phone" form={formId} maxLength={32} name="phone" required defaultValue={partner.phone} /></td>
                    <td><input aria-label="Email" form={formId} maxLength={254} name="email" type="email" defaultValue={partner.email ?? ""} /></td>
                    <td><textarea aria-label="Service coverage" form={formId} maxLength={1000} name="service_coverage" required rows={2} defaultValue={partner.service_coverage} /></td>
                    <td>
                      <select aria-label="Partner status" form={formId} name="is_active" defaultValue={String(partner.is_active)}>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </td>
                    <td><button className="btn-secondary" form={formId} type="submit">Save</button></td>
                  </tr>
                );
              }) : (
                <tr><td className="collection-message" colSpan={7}>No delivery partners have been added.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <p className="order-queue-note">Contact information is restricted to super admins and operations staff. Inactive partners remain linked to historical shipments but cannot be newly selected.</p>
    </div>
  );
}
