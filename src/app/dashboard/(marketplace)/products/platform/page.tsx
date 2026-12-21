import Link from "next/link";
import { AdminListSearch } from "@/components/admin-list-search";
import { AdminProductActions } from "@/components/admin-product-management";
import { PlatformStoreSetup } from "@/components/platform-store-setup";
import { adminSearchPattern, normalizeAdminSearchQuery } from "@/lib/admin-search";
import { requirePermission } from "@/lib/auth/permissions";
import { hasCatalogManagementRole, hasSuperAdminRole } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { loadPlatformStore } from "@/lib/platform-store";

const filters = [
  { value: "live", label: "Live" },
  { value: "draft", label: "Drafts" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const;

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

type StoreCandidate = {
  user_id: string;
  store_name: string;
  business_name: string | null;
  legal_full_name: string | null;
};

function isStoreCandidate(value: unknown): value is StoreCandidate {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.user_id === "string"
    && typeof row.store_name === "string"
    && (typeof row.business_name === "string" || row.business_name === null)
    && (typeof row.legal_full_name === "string" || row.legal_full_name === null);
}

export default async function PlatformProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requirePermission("products.read");
  const canManage = await hasCatalogManagementRole();
  const isSuperAdmin = canManage && await hasSuperAdminRole();
  const { status, q } = await searchParams;
  const search = normalizeAdminSearchQuery(q);
  const activeFilter = filters.find(({ value }) => value === status)?.value ?? "live";
  const supabase = await createClient();
  const { store, error: storeError, migrationPending: storeMigrationPending } = await loadPlatformStore(supabase);

  let candidates: StoreCandidate[] = [];
  let candidatesError: unknown = null;
  if (!store && !storeError && !storeMigrationPending && isSuperAdmin) {
    const { data, error } = await supabase.rpc("admin_list_platform_store_candidates");
    candidatesError = error;
    if (!error) {
      if (!Array.isArray(data) || !data.every(isStoreCandidate)) {
        candidatesError = new Error("Official-store candidates returned an invalid result.");
      } else {
        candidates = data;
      }
    }
  }

  let products: Array<{
    id: string;
    name: string;
    price_kobo: number;
    stock_quantity: number;
    status: string;
    created_at: string;
    categories: { name: string } | { name: string }[] | null;
    product_images: { storage_path: string; position: number }[] | null;
  }> | null = null;
  let productsError: unknown = null;
  if (!storeError && store) {
    let query = supabase
      .from("products")
      .select("id, name, price_kobo, stock_quantity, status, created_at, categories!products_category_id_fkey(name), product_images(storage_path, position)")
      .eq("vendor_id", store.user_id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (activeFilter !== "all") query = query.eq("status", activeFilter);
    if (search) query = query.ilike("name", adminSearchPattern(search));
    const result = await query;
    products = result.data;
    productsError = result.error;
  }

  if (storeError) console.error("Unable to load SpaciMore Official Store.", storeError);
  if (candidatesError) console.error("Unable to load official-store setup candidates.", candidatesError);
  if (productsError) console.error("Unable to load SpaciMore Official Store products.", productsError);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>SpaciMore Official Store</h1>
          <p className="page-description">Manage platform-owned products. New and updated listings publish directly without vendor review.</p>
        </div>
        <div className="page-heading-actions">
          {store && canManage ? <Link className="btn" href="/dashboard/products/new">Add product</Link> : null}
          <Link className="overview-link" href="/dashboard/products">Vendor submissions <span aria-hidden="true">→</span></Link>
        </div>
      </div>

      {storeError ? (
        <section className="panel collection-panel"><p className="collection-message" role="alert">Official-store status could not be loaded. Check that the migration is applied and refresh.</p></section>
      ) : !store ? (
        <section className="panel admin-product-panel">
          <h2>Official store setup required</h2>
          <p className="page-description">
            SpaciMore needs its own approved seller account to use the existing checkout and fulfillment flow. No vendor account has been assigned automatically.
          </p>
          {storeMigrationPending ? (
            <p className="collection-message">Apply the SpaciMore Official Store migration before configuring the account or adding products.</p>
          ) : isSuperAdmin ? candidatesError ? (
            <p className="collection-message" role="alert">Eligible accounts could not be loaded. Check that the official-store migration is applied and refresh.</p>
          ) : (
            <PlatformStoreSetup candidates={candidates} />
          ) : (
            <p className="collection-message">Ask a super admin to configure the dedicated SpaciMore seller account.</p>
          )}
        </section>
      ) : (
        <>
          <AdminListSearch
            action="/dashboard/products/platform"
            placeholder="Search official store products by name"
            preservedParams={{ status: activeFilter }}
            query={search}
          />
          <nav aria-label="Official store product status" className="vendor-filters">
            {filters.map(({ value, label }) => (
              <Link
                aria-current={activeFilter === value ? "page" : undefined}
                className={activeFilter === value ? "active" : undefined}
                href={`/dashboard/products/platform?status=${value}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                key={value}
              >
                {label}
              </Link>
            ))}
          </nav>
          <section className="panel collection-panel">
            <div className="table-scroll">
              <table>
                <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th>{canManage ? <th>Actions</th> : null}</tr></thead>
                <tbody>
                  {productsError ? (
                    <tr><td className="collection-message" colSpan={canManage ? 7 : 6} role="alert">SpaciMore products could not be loaded. Check the catalog migration and try again.</td></tr>
                  ) : products?.length ? products.map((product) => {
                    const category = Array.isArray(product.categories) ? product.categories[0] : product.categories;
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="product-thumbs">
                            {[...(product.product_images ?? [])].sort((a, b) => a.position - b.position).map((image) => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img alt="" height={44} key={image.storage_path} src={supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl} width={44} />
                            ))}
                          </div>
                          {product.name}
                        </td>
                        <td>SpaciMore Official Store</td>
                        <td>{category?.name ?? "Uncategorised"}</td>
                        <td>{naira.format(Number(product.price_kobo) / 100)}</td>
                        <td>{product.stock_quantity}</td>
                        <td><span className={`user-status product-status-${product.status}`}>{product.status}</span></td>
                        {canManage ? <td><AdminProductActions productId={product.id} status={product.status} /></td> : null}
                      </tr>
                    );
                  }) : (
                    <tr><td className="collection-message" colSpan={canManage ? 7 : 6}>{search ? "No official store products match this search and status." : `No ${activeFilter === "all" ? "" : `${activeFilter} `}SpaciMore products yet.`}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
