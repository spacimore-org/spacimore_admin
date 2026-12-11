import { notFound } from "next/navigation";
import { SystemSettingsDashboard } from "@/components/system-settings-dashboard";
import { getManagementSection } from "@/lib/management-dashboards";

export default async function SystemSettingsSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("system-settings", section)) notFound();

  return <SystemSettingsDashboard sectionSlug={section} />;
}
