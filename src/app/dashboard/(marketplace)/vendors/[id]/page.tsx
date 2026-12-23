import Link from "next/link";
import { notFound } from "next/navigation";
import { VendorReviewForm } from "@/components/vendor-review-form";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bucket = "vendor-verification-documents";

const documentFields = [
  ["identity_document_path", "Identity document"],
  ["business_registration_document_path", "Business registration document"],
  ["additional_document_path", "Additional document"],
  ["business_logo_path", "Business logo"],
  ["store_logo_path", "Store logo"],
  ["store_banner_path", "Store banner"],
] as const;

export default async function VendorReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviewed?: string }>;
}) {
  await requirePermission("vendors.read");
  const canReview = await hasPermission("vendors.review");
  const [{ id }, { reviewed }] = await Promise.all([params, searchParams]);
  if (!uuidPattern.test(id)) notFound();

  const supabase = await createClient();
  const { data: vendor, error } = await supabase.from("vendor_profiles").select("*").eq("user_id", id).maybeSingle();
  if (error) throw error;
  if (!vendor || vendor.is_platform_store) notFound();

  const documents = await Promise.all(documentFields.map(async ([field, label]) => {
    const path = vendor[field];
    if (typeof path !== "string" || !path) return null;
    const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
    return { label, url: data?.signedUrl ?? null };
  }));

  const details = [
    ["Seller type", vendor.seller_type],
    ["Legal name", vendor.legal_full_name],
    ["Contact email", vendor.contact_email],
    ["Contact phone", vendor.contact_phone],
    ["Business name", vendor.business_name],
    ["Registration number", vendor.registration_number],
    ["Business type", vendor.business_type],
    ["Business category", vendor.business_category],
    ["Business address", vendor.business_address],
    ["Store name", vendor.store_name],
    ["Store category", vendor.store_category],
    ["Store address", vendor.store_address],
    ["Last review note", vendor.review_note],
  ].filter((row): row is [string, string] => typeof row[1] === "string" && row[1].length > 0);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><Link href="/dashboard/vendors">Vendors</Link> / Review</p>
          <h1>{vendor.business_name || vendor.store_name || vendor.legal_full_name}</h1>
          <p className="page-description">Review the submitted details and documents before making a decision.</p>
        </div>
        <span className={`user-status vendor-status-${vendor.verification_status}`}>{vendor.onboarding_status === "draft" ? "draft" : vendor.onboarding_status === "changes_requested" ? "changes requested" : vendor.verification_status}</span>
      </div>
      {(reviewed === "approved" || reviewed === "rejected") && <p className="vendor-review-notice" role="status">Vendor {reviewed}.</p>}
      <div className="vendor-review-grid">
        <section className="panel vendor-review-panel">
          <h2>Application details</h2>
          <dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section>
        <section className="panel vendor-review-panel">
          <h2>Documents</h2>
          {documents.some(Boolean) ? (
            <ul className="vendor-documents">
              {documents.map((document) => document && (
                <li key={document.label}>{document.url ? <a href={document.url} rel="noreferrer" target="_blank">{document.label}</a> : <span>{document.label} (unavailable)</span>}</li>
              ))}
            </ul>
          ) : <p className="page-description">No documents were submitted.</p>}
          <p className="vendor-document-note">Document links expire after five minutes.</p>
          {canReview && vendor.onboarding_status === "submitted" ? (
            <VendorReviewForm status={vendor.verification_status} vendorId={vendor.user_id} />
          ) : null}
          {vendor.onboarding_status !== "submitted" && (
            <p className="page-description">This application is not ready for review yet.</p>
          )}
          <div className="vendor-export-actions" aria-label="Download vendor information">
            <a className="btn btn-secondary" href={`/dashboard/vendors/${vendor.user_id}/export?format=pdf`}>
              Download vendor info (PDF)
            </a>
            <a className="btn btn-secondary" href={`/dashboard/vendors/${vendor.user_id}/export?format=doc`}>
              Download vendor info (DOC)
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
