import { requirePermission } from "@/lib/auth/permissions";

export default async function VendorEarningsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePermission("vendor_earnings.read");
  return children;
}
