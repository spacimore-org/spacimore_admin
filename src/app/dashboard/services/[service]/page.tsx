import { notFound } from "next/navigation";
import { ServiceDashboard, serviceDashboards } from "@/components/service-dashboard";
import { requirePermission } from "@/lib/auth/permissions";

export function generateStaticParams() {
  return Object.keys(serviceDashboards).map((service) => ({ service }));
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ service: string }>;
}) {
  await requirePermission("services.read");
  const { service } = await params;
  const config = serviceDashboards[service];
  if (!config) notFound();

  return <ServiceDashboard config={config} />;
}
