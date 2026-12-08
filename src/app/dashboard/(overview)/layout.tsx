import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function OverviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="overview">{children}</AdminDashboardLayout>;
}
