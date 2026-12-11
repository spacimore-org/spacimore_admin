import type { createClient } from "@/lib/supabase/server";

export type AdminNotification = {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  href: string;
  created_at: string;
  read_at: string | null;
};

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export async function getAdminNotifications(
  supabase: SupabaseServerClient,
  recipientId: string,
) {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, notification_type, title, body, href, created_at, read_at")
    .eq("recipient_id", recipientId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return data ?? [];
}

export async function getUnreadAdminNotificationCount(
  supabase: SupabaseServerClient,
  recipientId: string,
): Promise<number | null> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", recipientId)
    .is("read_at", null);

  if (error) {
    console.error("Unable to load the unread admin notification count. Apply the in-app notifications migration if it is pending.", error);
    return null;
  }
  return count ?? 0;
}
