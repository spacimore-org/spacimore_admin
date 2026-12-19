import { requirePermission } from "@/lib/auth/permissions";
import MerchantStudioApp from "@/components/merchant-studio/MerchantStudioApp";
import "@/components/merchant-studio/merchant-studio.css";

export default async function MerchantStudioPage() {
  const user = await requirePermission("warehousing.read");
  return <MerchantStudioApp email={user.email ?? ""} />;
}
