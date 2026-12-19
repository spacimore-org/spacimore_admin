import { AdminShell } from "@/components/admin-shell";
import { getGrantedPermissions, requirePermission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getUnreadAdminNotificationCount } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { managementAreaPermissions, type DashboardArea } from "@/lib/management-dashboards";

function httpAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export async function AdminDashboardLayout({
  children,
  area,
}: {
  children: React.ReactNode;
  area: DashboardArea;
}) {
  const user = area === "overview" || area === "marketplace"
    ? await requireAdmin()
    : await requirePermission(managementAreaPermissions[area]);
  const supabase = await createClient();
  const [allowedPermissions, unreadNotifications] = await Promise.all([
    getGrantedPermissions(),
    getUnreadAdminNotificationCount(supabase, user.id),
  ]);
  const avatarUrl = httpAvatarUrl(user.user_metadata?.avatar_url ?? user.user_metadata?.picture);

  return (
    <AdminShell
      allowedPermissions={allowedPermissions}
      area={area}
      avatarUrl={avatarUrl}
      email={user.email ?? ""}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </AdminShell>
  );
}
