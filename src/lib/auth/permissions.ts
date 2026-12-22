import { cache } from "react";
import { redirect } from "next/navigation";
import { commissionPermissionsForRole, getActiveStaffRole, parsePermissionList } from "@/lib/auth/authorization";
import { createClient } from "@/lib/supabase/server";

export const permissionNames = [
  "vendors.read",
  "vendors.review",
  "users.read",
  "products.read",
  "products.review",
  "orders.read",
  "orders.requests.review",
  "orders.returns.receive",
  "orders.refunds.record",
  "orders.address.read",
  "finance.read",
  "vendor_earnings.read",
  "commission_rules.read",
  "commission_rules.manage",
  "commission_reports.read",
  "shipments.read",
  "shipments.manage",
  "shipments.address.read",
  "delivery_partners.manage",
  "warehousing.read",
  "warehousing.manage",
  "warehousing.pricing.manage",
  "categories.manage",
  "audit.read",
  "staff.read",
  "staff.manage",
  "dashboard.ecommerce.read",
  "dashboard.artisans.read",
  "dashboard.storage.read",
  "dashboard.agents.read",
  "dashboard.spacekoin.read",
  "dashboard.rewards.read",
  "dashboard.communications.read",
  "dashboard.business.read",
  "dashboard.system_settings.read",
  "services.read",
] as const;

export type Permission = (typeof permissionNames)[number];

const loadGrantedPermissions = cache(async (): Promise<Permission[]> => {
  const supabase = await createClient();
  const [permissionResult, role] = await Promise.all([
    supabase.rpc("admin_get_permissions"),
    getActiveStaffRole(async () => await supabase.rpc("admin_get_current_staff_role")),
  ]);
  const { data, error } = permissionResult;
  if (error) {
    console.error("Unable to load current staff permissions.", error);
    return [];
  }

  const permissions = parsePermissionList(data, permissionNames);
  if (!permissions) {
    console.error("The staff-permission RPC returned an invalid result.", data);
    return [];
  }
  const commissionPermissions = commissionPermissionsForRole(role);
  return [...permissions, ...commissionPermissions.filter((permission) => !permissions.includes(permission))];
});

export async function getGrantedPermissions(): Promise<Permission[]> {
  return loadGrantedPermissions();
}

export async function hasPermission(permission: Permission): Promise<boolean> {
  return (await getGrantedPermissions()).includes(permission);
}

export async function requirePermission(permission: Permission) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") throw error;
  if (!data.user) redirect("/login");
  if (!(await hasPermission(permission))) redirect("/access-denied");

  return data.user;
}
