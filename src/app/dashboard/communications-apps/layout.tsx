import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function CommunicationsAppsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="communications">{children}</AdminDashboardLayout>;
}
