"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveDeliveryPartnerAction(formData: FormData): Promise<void> {
  await requirePermission("delivery_partners.manage");
  const id = readFormString(formData, "partner_id");
  const companyName = readFormString(formData, "company_name");
  const contactPerson = readFormString(formData, "contact_person");
  const phone = readFormString(formData, "phone");
  const email = readFormString(formData, "email");
  const serviceCoverage = readFormString(formData, "service_coverage");
  const isActiveValue = readFormString(formData, "is_active");
  const isActive = isActiveValue === "true";

  if (
    (id && !uuidPattern.test(id))
    || companyName.length < 2
    || companyName.length > 120
    || contactPerson.length < 2
    || contactPerson.length > 120
    || phone.length < 7
    || phone.length > 32
    || email.length > 254
    || serviceCoverage.length < 2
    || serviceCoverage.length > 1000
    || (isActiveValue !== "true" && isActiveValue !== "false")
    || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    redirect("/dashboard/delivery-partners?error=invalid");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_delivery_partner", {
    p_partner_id: id || null,
    p_company_name: companyName,
    p_contact_person: contactPerson,
    p_phone: phone,
    p_email: email || null,
    p_service_coverage: serviceCoverage,
    p_is_active: isActive,
  });
  if (error) {
    console.error("Unable to save delivery partner.", error);
    redirect(`/dashboard/delivery-partners?error=${error.code === "42501" ? "forbidden" : error.code === "22023" ? "invalid" : "save-failed"}`);
  }

  revalidatePath("/dashboard/delivery-partners");
  revalidatePath("/dashboard/shipments");
  redirect("/dashboard/delivery-partners?saved=1");
}
