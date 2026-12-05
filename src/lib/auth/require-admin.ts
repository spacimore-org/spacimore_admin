import { redirect } from "next/navigation";
import { getActiveStaffRole } from "@/lib/auth/authorization";
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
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

  return data.user;
}
