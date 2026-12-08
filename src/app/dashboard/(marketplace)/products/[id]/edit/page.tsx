import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminProductForm } from "@/components/admin-product-management";
import { requireSuperAdmin } from "@/lib/auth/require-admin";
import { isUuid } from "@/lib/admin-products";
import { createClient } from "@/lib/supabase/server";

type VendorProfile = {
  business_name: string | null;
  store_name: string | null;
  legal_full_name: string | null;
};

function getVendorName(value: VendorProfile | VendorProfile[] | null) {
  const vendor = Array.isArray(value) ? value[0] : value;
  return vendor?.business_name || vendor?.store_name || vendor?.legal_full_name || "Unknown vendor";
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const [productResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select("id, vendor_id, name, description, price_kobo, stock_quantity, category_id, status, product_images(id, storage_path, position), vendor_profiles(business_name, store_name, legal_full_name)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categories").select("id, name").order("name"),
  ]);
  if (productResult.error) console.error("Unable to load a product for admin editing.", productResult.error);
  if (categoriesResult.error) console.error("Unable to load categories for product editing.", categoriesResult.error);

  if (productResult.error || categoriesResult.error) {
    return (
      <div className="page-content">
        <div className="page-heading"><div><p className="eyebrow">Marketplace / Catalog</p><h1>Edit product</h1></div></div>
        <p className="collection-message" role="alert">Product details could not be loaded. Refresh and try again.</p>
      </div>
    );
  }
  const product = productResult.data;
  if (!product) notFound();

  const vendorName = getVendorName(product.vendor_profiles);
  const images = [...(product.product_images ?? [])]
    .sort((first, second) => first.position - second.position)
    .map((image) => ({
      id: image.id,
      url: supabase.storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl,
    }));
  const categories = categoriesResult.data ?? [];

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Catalog</p>
          <h1>Edit product</h1>
          <p className="page-description">Update this listing on behalf of {vendorName}.</p>
        </div>
        <Link className="overview-link" href="/dashboard/products">Back to products <span aria-hidden="true">→</span></Link>
      </div>
      {product.status === "archived" ? (
        <section className="panel admin-product-panel">
          <p className="collection-message">Archived products cannot be edited. Restore the product from the product list first.</p>
          {images.length ? (
            <div className="product-thumbs">
              {images.map((image, index) => <Image alt={`Product image ${index + 1}`} height={44} key={image.id} src={image.url} unoptimized width={44} />)}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="panel admin-product-panel">
          <AdminProductForm
            categories={categories}
            product={{
              id: product.id,
              vendorId: product.vendor_id,
              vendorName,
              name: product.name,
              description: product.description,
              priceKobo: Number(product.price_kobo),
              stockQuantity: product.stock_quantity,
              categoryId: product.category_id,
              status: product.status,
              images,
            }}
          />
        </section>
      )}
    </div>
  );
}
