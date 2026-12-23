import { notFound } from "next/navigation";
import { ManagementDashboard } from "@/components/management-dashboard";
import { VoucherManagement } from "@/components/voucher-management";
import { getManagementSection } from "@/lib/management-dashboards";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function EcommerceManagementSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!getManagementSection("ecommerce", section)) notFound();
  if (section === "promotions-discounts") {
    await requirePermission("dashboard.ecommerce.read");
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_list_vouchers");
    const vouchers = error ? [] : (Array.isArray(data) ? data : []);
    return <VoucherManagement initialVouchers={vouchers} loadError={error ? "Vouchers could not be loaded. Confirm the voucher migration is applied." : ""} />;
  }

  return <ManagementDashboard area="ecommerce" sectionSlug={section} />;
}
