import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function CommunicationsAppsSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("communications", section)) notFound();

  return <ManagementDashboard area="communications" sectionSlug={section} />;
}
