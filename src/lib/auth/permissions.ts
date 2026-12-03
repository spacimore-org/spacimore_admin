import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const adminRoles = ["super_admin", "moderator", "support", "finance", "operations"] as const;
export type AdminRole = (typeof adminRoles)[number];

export const permissions = {
  "vendors.read": ["super_admin", "moderator", "support"],
  "vendors.review": ["super_admin", "moderator"],
  "users.read": ["super_admin", "support"],
  "products.read": ["super_admin", "moderator", "support"],
  "products.review": ["super_admin", "moderator"],
  "orders.read": ["super_admin", "support", "operations"],
  "finance.read": ["super_admin", "finance"],
  "vendor_earnings.read": ["super_admin", "finance"],
  "shipments.read": ["super_admin", "support", "operations"],
  "shipments.manage": ["super_admin", "operations"],
  "shipments.address.read": ["super_admin", "operations"],
  "delivery_partners.manage": ["super_admin", "operations"],
  "categories.manage": ["super_admin", "moderator"],
  "audit.read": ["super_admin"],
} as const satisfies Record<string, readonly AdminRole[]>;

export type Permission = keyof typeof permissions;

type AdminUser = { app_metadata: Record<string, unknown> };

// An admin without an explicit admin_role is the original single admin.
// An unrecognised admin_role gets no permissions, matching the SQL helpers.
export function getAdminRole(user: AdminUser): AdminRole | null {
  const role = user.app_metadata.admin_role;
  if (role === undefined || role === null) return "super_admin";
  return adminRoles.find((candidate) => candidate === role) ?? null;
}

export function can(user: AdminUser, permission: Permission) {
  const allowed: readonly AdminRole[] = permissions[permission];
  const role = getAdminRole(user);
  return role !== null && allowed.includes(role);
}

export async function requirePermission(permission: Permission) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") throw error;
  if (!data.user) redirect("/login");
  if (data.user.app_metadata.role !== "admin" || !can(data.user, permission)) {
    redirect("/access-denied");
  }

  return data.user;
}
