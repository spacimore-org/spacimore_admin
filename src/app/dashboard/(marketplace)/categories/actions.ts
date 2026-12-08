"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export type CategoryState = { error?: string; done?: string };

export async function saveCategoryAction(
  _previousState: CategoryState,
  formData: FormData,
): Promise<CategoryState> {
  await requirePermission("categories.manage");

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const id = String(formData.get("id") ?? "");
  const isActive = formData.get("isActive") === "on";

  if (name.length < 2 || name.length > 80) return { error: "Enter a name between 2 and 80 characters." };
  if (!slugPattern.test(slug) || slug.length > 80) return { error: "Use lowercase letters, numbers and single hyphens for the slug." };
  if (id && !uuidPattern.test(id)) return { error: "This category could not be identified." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_category", {
    p_name: name,
    p_slug: slug,
    p_is_active: isActive,
    p_id: id || null,
  });

  if (error) {
    if (error.code === "23505") return { error: "That slug is already used by another category." };
    if (error.code === "42501") return { error: "You do not have permission to manage categories." };
    return { error: "The category could not be saved. Check that the catalog migrations are applied." };
  }

  revalidatePath("/dashboard/categories");
  return { done: id ? "Category updated." : "Category added." };
}
