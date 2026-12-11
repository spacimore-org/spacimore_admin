import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function AgentManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="agents">{children}</AdminDashboardLayout>;
}
