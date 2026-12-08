import { redirect } from "next/navigation";
import { getActiveStaffRole } from "@/lib/auth/authorization";
import { createClient } from "@/lib/supabase/server";

async function getAdminSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    throw error;
  }

  if (!data.user) {
    redirect("/login");
  }

  const role = await getActiveStaffRole(async () => await supabase.rpc("admin_get_current_staff_role"));
  if (!role) redirect("/access-denied");

  return { user: data.user, role };
}

export async function requireAdmin() {
  const { user } = await getAdminSession();
  return user;
}

export async function requireSuperAdmin() {
  const { user, role } = await getAdminSession();
  if (role !== "super_admin") redirect("/access-denied");
  return user;
}

export async function requireCatalogManagement() {
  const { user, role } = await getAdminSession();
  if (role !== "super_admin" && role !== "catalog_manager") redirect("/access-denied");
  return user;
}

export async function hasSuperAdminRole() {
  const { role } = await getAdminSession();
  return role === "super_admin";
}

export async function hasCatalogManagementRole() {
  const { role } = await getAdminSession();
  return role === "super_admin" || role === "catalog_manager";
}
