import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="marketplace">{children}</AdminDashboardLayout>;
}
