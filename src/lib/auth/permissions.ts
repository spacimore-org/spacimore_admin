import { redirect } from "next/navigation";
import { permissionGranted } from "@/lib/auth/authorization";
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
  "shipments.read",
  "shipments.manage",
  "shipments.address.read",
  "delivery_partners.manage",
  "warehousing.read",
  "warehousing.manage",
  "warehousing.pricing.manage",
  "categories.manage",
  "audit.read",
] as const;

export type Permission = (typeof permissionNames)[number];

export async function hasPermission(permission: Permission): Promise<boolean> {
  const supabase = await createClient();
  return permissionGranted(async () => await supabase.rpc("admin_has_permission", {
    p_permission: permission,
  }));
}

export async function requirePermission(permission: Permission) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") throw error;
  if (!data.user) redirect("/login");
  if (!(await hasPermission(permission))) redirect("/access-denied");

  return data.user;
}
