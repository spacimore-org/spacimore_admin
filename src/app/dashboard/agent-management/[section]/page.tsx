import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function AgentManagementSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("agents", section)) notFound();

  return <ManagementDashboard area="agents" sectionSlug={section} />;
}
