import { ProductReviewForm } from "@/components/product-review-form";
import { AdminListSearch } from "@/components/admin-list-search";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { adminSearchPattern, normalizeAdminSearchQuery } from "@/lib/admin-search";
import { hasCatalogManagementRole } from "@/lib/auth/require-admin";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

const filters = [
  { value: "pending", label: "Pending review" },
  { value: "live", label: "Live" },
  { value: "rejected", label: "Rejected" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const;

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requirePermission("products.read");
  const { status, q } = await searchParams;
  const search = normalizeAdminSearchQuery(q);
  const activeFilter = filters.find(({ value }) => value === status)?.value ?? "pending";
  const [canReview, canManage] = await Promise.all([
    hasPermission("products.review"),
    hasCatalogManagementRole(),
  ]);
  const showActions = canReview && activeFilter === "pending";

  const supabase = await createClient();
  const { store, error: storeError } = await loadPlatformStore(supabase);
  const productResult = storeError ? null : await (async () => {
    let query = supabase
      .from("products")
      .select("id, name, description, price_kobo, stock_quantity, color_options, size_options, unit_weight_kg, unit_length_cm, unit_width_cm, unit_height_cm, status, created_at, categories(name), vendor_profiles(business_name, store_name, legal_full_name), product_images(storage_path, position)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (store) query = query.neq("vendor_id", store.user_id);
    if (activeFilter !== "all") query = query.eq("status", activeFilter);
    if (search) query = query.ilike("name", adminSearchPattern(search));
    return await query;
  })();
  const products = productResult?.data;
  const error = storeError || productResult?.error;

  if (error) console.error("Unable to load products.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>Vendor submissions</h1>
          <p className="page-description">Review listings submitted by individual and business vendors.</p>
        </div>
        <div className="page-heading-actions">
          {canManage ? <Link className="btn" href="/dashboard/products/platform">SpaciMore Official Store</Link> : null}
          <Link className="overview-link" href="/dashboard/categories">Manage categories <span aria-hidden="true">→</span></Link>
        </div>
      </div>
      <AdminListSearch
        action="/dashboard/products"
        placeholder="Search products by name"
        preservedParams={{ status: activeFilter }}
        query={search}
      />
      <nav aria-label="Product status" className="vendor-filters">
        {filters.map(({ value, label }) => (
          <Link aria-current={activeFilter === value ? "page" : undefined} className={activeFilter === value ? "active" : undefined} href={`/dashboard/products?status=${value}${search ? `&q=${encodeURIComponent(search)}` : ""}`} key={value}>{label}</Link>
        ))}
      </nav>
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Product</th><th>Vendor</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th>{showActions ? <th>Actions</th> : null}</tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td className="collection-message" colSpan={showActions ? 7 : 6} role="alert">
                  Vendor submissions are not available. Check the marketplace catalog and official-store migrations, then refresh.
                </td></tr>
              ) : products?.length ? products.map((product) => {
                const vendor = Array.isArray(product.vendor_profiles) ? product.vendor_profiles[0] : product.vendor_profiles;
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
                    <td>{vendor?.business_name || vendor?.store_name || vendor?.legal_full_name || "Unknown"}</td>
                    <td>{category?.name ?? "Uncategorised"}</td>
                    <td>{naira.format(Number(product.price_kobo) / 100)}</td>
                    <td>{product.stock_quantity}</td>
                    <td><span className={`user-status product-status-${product.status}`}>{product.status}</span></td>
                    {showActions ? (
                      <td>
                        {canReview && activeFilter === "pending" ? (
                          <ProductReviewForm
                            product={{
                              id: product.id,
                              name: product.name,
                              description: product.description,
                              priceKobo: Number(product.price_kobo),
                              stockQuantity: product.stock_quantity,
                              category: category?.name ?? null,
                              vendor: vendor?.business_name || vendor?.store_name || vendor?.legal_full_name || null,
                              colorOptions: product.color_options,
                              sizeOptions: product.size_options,
                              weightKg: product.unit_weight_kg === null ? null : Number(product.unit_weight_kg),
                              lengthCm: product.unit_length_cm === null ? null : Number(product.unit_length_cm),
                              widthCm: product.unit_width_cm === null ? null : Number(product.unit_width_cm),
                              heightCm: product.unit_height_cm === null ? null : Number(product.unit_height_cm),
                              images: [...(product.product_images ?? [])]
                                .sort((a, b) => a.position - b.position)
                                .map(({ storage_path, position }) => ({
                                  url: supabase.storage.from("product-images").getPublicUrl(storage_path).data.publicUrl,
                                  position,
                                })),
                            }}
                          />
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                );
              }) : (
                <tr><td className="collection-message" colSpan={showActions ? 7 : 6}>{search ? "No products match this search and status." : `No ${activeFilter === "all" ? "" : `${activeFilter} `}vendor submissions.`}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
