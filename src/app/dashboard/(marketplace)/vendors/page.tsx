import Link from "next/link";
import { requirePermission } from "@/lib/auth/permissions";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";

const filters = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
] as const;

function vendorName(vendor: { business_name: string | null; store_name: string | null; legal_full_name: string }) {
  return vendor.business_name || vendor.store_name || vendor.legal_full_name;
}

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requirePermission("vendors.read");
  const { status } = await searchParams;
  const activeFilter = filters.find(({ value }) => value === status)?.value ?? "pending";
  const supabase = await createClient();
  const { store, error: storeError } = await loadPlatformStore(supabase);
  let query = supabase
    .from("vendor_profiles")
    .select("user_id, seller_type, legal_full_name, business_name, store_name, contact_email, verification_status, created_at")
    .order("created_at", { ascending: false });
  if (store) query = query.neq("user_id", store.user_id);
  if (activeFilter !== "all") query = query.eq("verification_status", activeFilter);
  const vendorResult = storeError ? null : await query;
  const vendors = vendorResult?.data ?? null;
  const error = storeError || vendorResult?.error;
  const errorCode = typeof error === "object" && error !== null && "code" in error ? error.code : null;

  if (error) console.error("Unable to load vendor applications.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Vendors</p>
          <h1>Vendor approvals</h1>
          <p className="page-description">Review vendor applications and verification documents.</p>
        </div>
        <span className="date-chip">{error ? "Unavailable" : `${vendors?.length ?? 0} vendors`}</span>
      </div>
      <nav aria-label="Vendor status" className="vendor-filters">
        {filters.map(({ value, label }) => (
          <Link aria-current={activeFilter === value ? "page" : undefined} className={activeFilter === value ? "active" : undefined} href={`/dashboard/vendors?status=${value}`} key={value}>{label}</Link>
        ))}
      </nav>
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Vendor</th><th>Type</th><th>Contact</th><th>Applied</th><th>Status</th><th><span className="sr-only">Review</span></th></tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td className="collection-message" colSpan={6} role="alert">
                  {errorCode === "PGRST205" || errorCode === "42P01" || errorCode === "42501"
                    ? "Vendor applications are not available yet. Apply the vendor approval migration to the Supabase project."
                    : "Vendor applications could not be loaded. Check your connection and try again."}
                </td></tr>
              ) : vendors?.length ? vendors.map((vendor) => (
                <tr key={vendor.user_id}>
                  <td>{vendorName(vendor)}</td>
                  <td className="vendor-type">{vendor.seller_type}</td>
                  <td>{vendor.contact_email}</td>
                  <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(vendor.created_at))}</td>
                  <td><span className={`user-status vendor-status-${vendor.verification_status}`}>{vendor.verification_status}</span></td>
                  <td><Link className="overview-link" href={`/dashboard/vendors/${vendor.user_id}`}>Review <span aria-hidden="true">→</span></Link></td>
                </tr>
              )) : (
                <tr><td className="collection-message" colSpan={6}>No {activeFilter === "all" ? "" : `${activeFilter} `}vendor applications.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
