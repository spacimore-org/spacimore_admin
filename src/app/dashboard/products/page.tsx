import { ProductReviewForm } from "@/components/product-review-form";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

const filters = [
  { value: "pending", label: "Pending review" },
  { value: "live", label: "Live" },
  { value: "rejected", label: "Rejected" },
  { value: "draft", label: "Drafts" },
  { value: "all", label: "All" },
] as const;

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requirePermission("products.read");
  const { status } = await searchParams;
  const activeFilter = filters.find(({ value }) => value === status)?.value ?? "pending";
  const canReview = await hasPermission("products.review");

  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select("id, name, price_kobo, stock_quantity, status, created_at, categories(name), vendor_profiles(business_name, store_name, legal_full_name), product_images(storage_path, position)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (activeFilter !== "all") query = query.eq("status", activeFilter);
  const { data: products, error } = await query;

  if (error) console.error("Unable to load products.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>Products</h1>
          <p className="page-description">Moderate vendor listings before they appear in the marketplace.</p>
        </div>
        <Link className="overview-link" href="/dashboard/categories">Manage categories <span aria-hidden="true">→</span></Link>
      </div>
      <nav aria-label="Product status" className="vendor-filters">
        {filters.map(({ value, label }) => (
          <Link aria-current={activeFilter === value ? "page" : undefined} className={activeFilter === value ? "active" : undefined} href={`/dashboard/products?status=${value}`} key={value}>{label}</Link>
        ))}
      </nav>
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Product</th><th>Vendor</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th>{canReview && activeFilter === "pending" ? <th>Review</th> : null}</tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td className="collection-message" colSpan={7} role="alert">
                  The catalog is not available yet. Apply the marketplace catalog migration and 20261130110000_admin_catalog.sql.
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
                    {canReview && activeFilter === "pending" ? <td><ProductReviewForm productId={product.id} /></td> : null}
                  </tr>
                );
              }) : (
                <tr><td className="collection-message" colSpan={7}>No {activeFilter === "all" ? "" : `${activeFilter} `}products yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
