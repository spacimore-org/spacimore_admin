import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function BusinessSystemManagementSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("business", section)) notFound();

  return <ManagementDashboard area="business" sectionSlug={section} />;
}
