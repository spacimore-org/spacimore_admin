import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function SpaceKoinManagementSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("spacekoin", section)) notFound();

  return <ManagementDashboard area="spacekoin" sectionSlug={section} />;
}
