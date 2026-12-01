import { AdminShell } from "@/components/admin-shell";
import { can, permissions, type Permission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import "./dashboard.css";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireAdmin();
  const allowedPermissions = Object.keys(permissions).filter(
    (permission): permission is Permission => can(user, permission as Permission),
  );

  return <AdminShell email={user.email ?? ""} allowedPermissions={allowedPermissions}>{children}</AdminShell>;
}
