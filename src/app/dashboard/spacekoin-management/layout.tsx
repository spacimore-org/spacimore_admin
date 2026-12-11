import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function SpaceKoinManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="spacekoin">{children}</AdminDashboardLayout>;
}
