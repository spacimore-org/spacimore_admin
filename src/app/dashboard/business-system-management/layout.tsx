import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function BusinessSystemManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="business">{children}</AdminDashboardLayout>;
}
