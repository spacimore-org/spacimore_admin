import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function RewardsManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="rewards">{children}</AdminDashboardLayout>;
}
