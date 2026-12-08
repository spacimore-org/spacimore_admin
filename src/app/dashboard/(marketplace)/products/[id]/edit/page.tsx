import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminProductForm } from "@/components/admin-product-management";
import { requireCatalogManagement } from "@/lib/auth/require-admin";
import { isUuid } from "@/lib/admin-products";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCatalogManagement();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const storeResult = await loadPlatformStore(supabase);
  if (storeResult.error) {
    console.error("Unable to load SpaciMore Official Store for product editing.", storeResult.error);
    return (
      <div className="page-content">
        <div className="page-heading"><div><p className="eyebrow">Marketplace / Catalog</p><h1>Edit product</h1></div></div>
        <p className="collection-message" role="alert">Official-store status could not be loaded. Check the migration and refresh.</p>
      </div>
    );
  }
  if (!storeResult.store) notFound();

  const [productResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, description, price_kobo, stock_quantity, category_id, status, product_images(id, storage_path, position)")
      .eq("id", id)
      .eq("vendor_id", storeResult.store.user_id)
      .maybeSingle(),
    supabase.from("categories").select("id, name").order("name"),
  ]);
  if (productResult.error) console.error("Unable to load a SpaciMore product for editing.", productResult.error);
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
          <h1>Edit SpaciMore product</h1>
          <p className="page-description">Update this SpaciMore Official Store listing. Saving publishes the changes immediately.</p>
        </div>
        <Link className="overview-link" href="/dashboard/products/platform">Back to SpaciMore products <span aria-hidden="true">→</span></Link>
      </div>
      {product.status === "archived" ? (
        <section className="panel admin-product-panel">
          <p className="collection-message">Archived products cannot be edited. Restore the product from the SpaciMore product list first.</p>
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
