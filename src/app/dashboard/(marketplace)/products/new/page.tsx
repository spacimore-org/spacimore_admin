import Link from "next/link";
import { AdminProductForm } from "@/components/admin-product-management";
import { requireCatalogManagement } from "@/lib/auth/require-admin";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";

export default async function NewProductPage() {
  await requireCatalogManagement();
  const supabase = await createClient();
  const [categoriesResult, storeResult] = await Promise.all([
    supabase.from("categories").select("id, name").eq("is_active", true).order("name"),
    loadPlatformStore(supabase),
  ]);
  if (categoriesResult.error) console.error("Unable to load categories for SpaciMore product creation.", categoriesResult.error);
  if (storeResult.error) console.error("Unable to load SpaciMore Official Store for product creation.", storeResult.error);

  const loadError = categoriesResult.error || storeResult.error;

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>Add SpaciMore product</h1>
          <p className="page-description">Create a platform-owned listing for SpaciMore Official Store.</p>
        </div>
        <Link className="overview-link" href="/dashboard/products/platform">Back to SpaciMore products <span aria-hidden="true">→</span></Link>
      </div>
      <section className="panel admin-product-panel">
        {loadError ? (
          <p className="collection-message" role="alert">Categories or official-store status could not be loaded. Check that the migration is applied and refresh.</p>
        ) : !storeResult.store ? (
          <p className="collection-message">
            {storeResult.migrationPending
              ? "Apply the SpaciMore Official Store migration before creating platform products."
              : "Configure SpaciMore Official Store before creating platform products."}
          </p>
        ) : (
          <AdminProductForm categories={categoriesResult.data ?? []} />
        )}
      </section>
    </div>
  );
}
