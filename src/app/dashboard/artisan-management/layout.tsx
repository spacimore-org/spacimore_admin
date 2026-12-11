import { AdminDashboardLayout } from "@/components/admin-dashboard-layout";

export default function ArtisanManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminDashboardLayout area="artisans">{children}</AdminDashboardLayout>;
}
