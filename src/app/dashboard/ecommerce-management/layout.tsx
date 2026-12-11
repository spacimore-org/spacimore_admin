import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function EcommerceManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="ecommerce">{children}</AdminDashboardLayout>;
}
