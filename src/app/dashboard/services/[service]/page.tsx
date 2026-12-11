import { notFound } from "next/navigation";
import { ServiceDashboard, serviceDashboards } from "@/components/service-dashboard";
import { requireAdmin } from "@/lib/auth/require-admin";

export function generateStaticParams() {
  return Object.keys(serviceDashboards).map((service) => ({ service }));
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ service: string }>;
}) {
  await requireAdmin();
  const { service } = await params;
  const config = serviceDashboards[service];
  if (!config) notFound();

  return <ServiceDashboard config={config} />;
}
