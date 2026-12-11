"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function openAdminNotification(formData: FormData) {
  const user = await requireAdmin();
  const notificationId = formData.get("notificationId");
  if (typeof notificationId !== "string" || !uuidPattern.test(notificationId)) {
    throw new Error("This notification could not be identified.");
  }

  const supabase = await createClient();
  const { data: notification, error: readError } = await supabase
    .from("notifications")
    .select("href")
    .eq("id", notificationId)
    .eq("recipient_id", user.id)
    .maybeSingle();
  if (readError) throw readError;
  if (!notification) throw new Error("This notification is no longer available.");
  if (!notification.href.startsWith("/") || notification.href.startsWith("//")) {
    throw new Error("This notification has an invalid destination.");
  }

  const { error: updateError } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", user.id)
    .is("read_at", null);
  if (updateError) throw updateError;

  revalidatePath("/dashboard/notifications");
  redirect(notification.href);
}

export async function markAllAdminNotificationsRead() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null);
  if (error) throw error;

  revalidatePath("/dashboard/notifications");
}
