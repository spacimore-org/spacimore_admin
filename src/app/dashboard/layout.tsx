import { AdminShell } from "@/components/admin-shell";
import { hasPermission, permissionNames } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import "./dashboard.css";

function httpAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireAdmin();
  const permissionResults = await Promise.all(
    permissionNames.map(async (permission) => ({
      permission,
      granted: await hasPermission(permission),
    })),
  );
  const allowedPermissions = permissionResults
    .filter(({ granted }) => granted)
    .map(({ permission }) => permission);
  const avatarUrl = httpAvatarUrl(user.user_metadata?.avatar_url ?? user.user_metadata?.picture);

  return <AdminShell avatarUrl={avatarUrl} email={user.email ?? ""} allowedPermissions={allowedPermissions}>{children}</AdminShell>;
}
