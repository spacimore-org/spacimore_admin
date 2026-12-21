import Link from "next/link";
import { AdminListSearch } from "@/components/admin-list-search";
import { requirePermission } from "@/lib/auth/permissions";
import { adminSearchPattern, normalizeAdminSearchQuery } from "@/lib/admin-search";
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
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requirePermission("vendors.read");
  const { status, q } = await searchParams;
  const search = normalizeAdminSearchQuery(q);
  const activeFilter = filters.find(({ value }) => value === status)?.value ?? "pending";
  const supabase = await createClient();
  const { store, error: storeError } = await loadPlatformStore(supabase);
  const createVendorQuery = () => {
    let query = supabase
      .from("vendor_profiles")
      .select("user_id, seller_type, legal_full_name, business_name, store_name, contact_email, verification_status, onboarding_status, created_at")
      .order("created_at", { ascending: false });
    if (store) query = query.neq("user_id", store.user_id);
    if (activeFilter !== "all") {
      query = query.eq("verification_status", activeFilter);
      if (activeFilter === "pending") query = query.eq("onboarding_status", "submitted");
    }
    return query;
  };
  let vendors: Array<{
    user_id: string;
    seller_type: string;
    legal_full_name: string;
    business_name: string | null;
    store_name: string | null;
    contact_email: string;
    verification_status: string;
    onboarding_status: string;
    created_at: string;
  }> | null = null;
  let error: unknown = storeError;

  if (!storeError) {
    if (search) {
      const pattern = adminSearchPattern(search);
      const results = await Promise.all([
        createVendorQuery().ilike("store_name", pattern).limit(100),
        createVendorQuery().ilike("business_name", pattern).limit(100),
        createVendorQuery().ilike("legal_full_name", pattern).limit(100),
        createVendorQuery().ilike("contact_email", pattern).limit(100),
      ]);
      const failedResult = results.find((result) => result.error);
      if (failedResult?.error) error = failedResult.error;
      else {
        const uniqueVendors = new Map<string, NonNullable<typeof results[number]["data"]>[number]>();
        for (const result of results) {
          for (const vendor of result.data ?? []) uniqueVendors.set(vendor.user_id, vendor);
        }
        vendors = [...uniqueVendors.values()].sort((first, second) =>
          second.created_at.localeCompare(first.created_at),
        );
      }
    } else {
      const result = await createVendorQuery();
      vendors = result.data;
      error = result.error;
    }
  }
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
      <AdminListSearch
        action="/dashboard/vendors"
        placeholder="Search vendors by name or email"
        preservedParams={{ status: activeFilter }}
        query={search}
      />
      <nav aria-label="Vendor status" className="vendor-filters">
        {filters.map(({ value, label }) => (
          <Link aria-current={activeFilter === value ? "page" : undefined} className={activeFilter === value ? "active" : undefined} href={`/dashboard/vendors?status=${value}${search ? `&q=${encodeURIComponent(search)}` : ""}`} key={value}>{label}</Link>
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
                  <td><span className={`user-status vendor-status-${vendor.onboarding_status === "draft" ? "pending" : vendor.verification_status}`}>{vendor.onboarding_status === "draft" ? "draft" : vendor.onboarding_status === "changes_requested" ? "changes requested" : vendor.verification_status}</span></td>
                  <td>{vendor.onboarding_status === "submitted" ? <Link className="overview-link" href={`/dashboard/vendors/${vendor.user_id}`}>Review <span aria-hidden="true">→</span></Link> : <span className="page-description">Not submitted</span>}</td>
                </tr>
              )              ) : (
                <tr><td className="collection-message" colSpan={6}>{search ? "No vendors match this search and status." : `No ${activeFilter === "all" ? "" : `${activeFilter} `}vendor applications.`}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
