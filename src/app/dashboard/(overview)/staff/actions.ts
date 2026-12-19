"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { staffRoles } from "@/lib/auth/authorization";
import { requirePermission } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const staffPath = "/dashboard/staff";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isStaffRole(value: string) {
  return staffRoles.some((role) => role === value);
}

function returnWithError(error: string): never {
  redirect(`${staffPath}?staff_error=${encodeURIComponent(error)}`);
}

function returnWithNotice(notice: string): never {
  revalidatePath(staffPath);
  revalidatePath("/dashboard/audit");
  redirect(`${staffPath}?staff_notice=${encodeURIComponent(notice)}`);
}

export async function inviteStaffAction(formData: FormData): Promise<void> {
  await requirePermission("staff.manage");
  const email = readFormString(formData, "email").toLowerCase();
  const role = readFormString(formData, "role");

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) returnWithError("invalid-email");
  if (!isStaffRole(role)) returnWithError("invalid-role");

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    console.error("Staff invitations require SUPABASE_SERVICE_ROLE_KEY to be configured.");
    returnWithError("invite-not-configured");
  }

  const admin = createAdminClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const redirectTo = new URL("/auth/callback?next=/update-password", siteUrl).toString();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
  if (error) {
    console.error("Unable to send a staff invitation.", error);
    returnWithError(error.code === "email_exists" ? "email-exists" : "invite-failed");
  }
  if (!data.user) {
    console.error("The Supabase invitation returned no user for the invited staff account.");
    returnWithError("invite-failed");
  }

  const supabase = await createClient();
  const { error: roleError } = await supabase.rpc("admin_assign_staff_role", {
    p_staff_id: data.user.id,
    p_role: role,
  });
  if (roleError) {
    console.error("Unable to assign the invited staff member's role.", roleError);
    const { error: cleanupError } = await admin.auth.admin.deleteUser(data.user.id);
    if (cleanupError) {
      console.error("Unable to remove the pending account after staff-role assignment failed.", cleanupError);
      returnWithError("invite-cleanup-failed");
    }
    returnWithError("role-assignment-failed");
  }

  returnWithNotice("invited");
}

export async function assignStaffRoleAction(formData: FormData): Promise<void> {
  await requirePermission("staff.manage");
  const staffId = readFormString(formData, "staff_id");
  const role = readFormString(formData, "role");
  if (!uuidPattern.test(staffId)) returnWithError("invalid-staff");
  if (!isStaffRole(role)) returnWithError("invalid-role");

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_assign_staff_role", {
    p_staff_id: staffId,
    p_role: role,
  });
  if (error) {
    console.error("Unable to update the staff member's role.", error);
    returnWithError(error.code === "23514" ? "last-super-admin" : "role-update-failed");
  }

  returnWithNotice("role-updated");
}

export async function suspendStaffAction(formData: FormData): Promise<void> {
  await requirePermission("staff.manage");
  const staffId = readFormString(formData, "staff_id");
  if (!uuidPattern.test(staffId)) returnWithError("invalid-staff");

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_suspend_staff", { p_staff_id: staffId });
  if (error) {
    console.error("Unable to suspend the staff member.", error);
    returnWithError(error.code === "23514" ? "last-super-admin" : "suspend-failed");
  }

  returnWithNotice("suspended");
}

export async function reactivateStaffAction(formData: FormData): Promise<void> {
  await requirePermission("staff.manage");
  const staffId = readFormString(formData, "staff_id");
  if (!uuidPattern.test(staffId)) returnWithError("invalid-staff");

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reactivate_staff", { p_staff_id: staffId });
  if (error) {
    console.error("Unable to reactivate the staff member.", error);
    returnWithError("reactivate-failed");
  }

  returnWithNotice("reactivated");
}
