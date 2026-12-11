import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function SystemSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="system-settings">{children}</AdminDashboardLayout>;
}
