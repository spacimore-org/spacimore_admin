import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function ArtisanManagementSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("artisans", section)) notFound();

  return <ManagementDashboard area="artisans" sectionSlug={section} />;
}
