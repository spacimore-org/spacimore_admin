import Link from "next/link";
import { AdminProductForm } from "@/components/admin-product-management";
import { requireSuperAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

export default async function NewProductPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const [categoriesResult, vendorsResult] = await Promise.all([
    supabase.from("categories").select("id, name").eq("is_active", true).order("name"),
    supabase
      .from("vendor_profiles")
      .select("user_id, business_name, store_name, legal_full_name")
      .eq("verification_status", "approved")
      .order("business_name"),
  ]);
  if (categoriesResult.error) console.error("Unable to load categories for product creation.", categoriesResult.error);
  if (vendorsResult.error) console.error("Unable to load approved vendors for product creation.", vendorsResult.error);

  const categories = categoriesResult.data ?? [];
  const vendors = (vendorsResult.data ?? []).map((vendor) => ({
    id: vendor.user_id,
    name: vendor.business_name || vendor.store_name || vendor.legal_full_name || "Approved vendor",
  }));
  const loadError = categoriesResult.error || vendorsResult.error;

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>Add product</h1>
          <p className="page-description">Create a product listing on behalf of an approved vendor.</p>
        </div>
        <Link className="overview-link" href="/dashboard/products">Back to products <span aria-hidden="true">→</span></Link>
      </div>
      <section className="panel admin-product-panel">
        {loadError ? (
          <p className="collection-message" role="alert">Approved vendors or categories could not be loaded. Refresh and try again.</p>
        ) : vendors.length === 0 ? (
          <p className="collection-message">There are no approved vendors available to receive a product listing.</p>
        ) : (
          <AdminProductForm categories={categories} vendors={vendors} />
        )}
      </section>
    </div>
  );
}
