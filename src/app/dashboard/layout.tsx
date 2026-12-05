import { AdminShell } from "@/components/admin-shell";
import { hasPermission, permissionNames } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import "./dashboard.css";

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

  return <AdminShell email={user.email ?? ""} allowedPermissions={allowedPermissions}>{children}</AdminShell>;
}
