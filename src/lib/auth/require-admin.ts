import { redirect } from "next/navigation";
import { getAdminRole } from "@/lib/auth/permissions";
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

  if (data.user.app_metadata.role !== "admin" || !getAdminRole(data.user)) {
    redirect("/access-denied");
  }

  return data.user;
}
