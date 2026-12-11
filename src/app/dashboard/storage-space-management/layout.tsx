import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function StorageSpaceManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="storage">{children}</AdminDashboardLayout>;
}
