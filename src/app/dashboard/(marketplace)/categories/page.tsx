import Link from "next/link";
import { CategoryForm } from "@/components/category-form";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function CategoriesPage() {
  await requirePermission("products.read");
  const canManage = await hasPermission("categories.manage");
  const supabase = await createClient();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug, is_active")
    .order("name");

  if (error) console.error("Unable to load categories.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><Link href="/dashboard/products">Products</Link> / Categories</p>
          <h1>Categories</h1>
          <p className="page-description">Organise the marketplace catalog. Inactive categories are hidden from shoppers.</p>
        </div>
      </div>
      {error ? (
        <p className="form-error" role="alert">The catalog is not available yet. Apply the marketplace catalog migration and 20261130110000_admin_catalog.sql.</p>
      ) : (
        <section className="panel vendor-review-panel">
          {canManage ? <><h2>Add a category</h2><CategoryForm /></> : null}
          <h2>All categories</h2>
          {categories?.length ? (
            <ul className="category-list">
              {categories.map((category) => (
                <li key={category.id}>{canManage ? <CategoryForm category={category} /> : `${category.name} (${category.slug})${category.is_active ? "" : " — inactive"}`}</li>
              ))}
            </ul>
          ) : <p className="page-description">No categories yet.</p>}
        </section>
      )}
    </div>
  );
}
