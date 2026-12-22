"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/permissions";
import { nairaToKobo, parseCommissionCalculation } from "@/lib/admin-commissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i;
const commissionsPath = "/dashboard/finance/commissions";

function readFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export type CommissionCalculatorState = {
  error?: string;
  calculation?: ReturnType<typeof parseCommissionCalculation>;
};

export type CommissionDeactivationState = {
  error?: string;
  done?: string;
};

export async function calculateCommissionAction(
  _previousState: CommissionCalculatorState,
  formData: FormData,
): Promise<CommissionCalculatorState> {
  await requirePermission("commission_rules.read");

  const productId = readFormString(formData, "product_id");
  const vendorId = readFormString(formData, "vendor_id");
  const lineTotalNaira = readFormString(formData, "line_total_naira");
  const evaluatedAtText = readFormString(formData, "evaluated_at");
  const lineTotalKobo = nairaToKobo(lineTotalNaira);

  if (!uuidPattern.test(productId) || !uuidPattern.test(vendorId)) {
    return { error: "Enter valid product and vendor UUIDs." };
  }
  if (lineTotalKobo === null) {
    return { error: "Enter a non-negative naira amount with at most two decimal places within the supported range." };
  }
  if (!timestampPattern.test(evaluatedAtText) || !Number.isFinite(Date.parse(evaluatedAtText))) {
    return { error: "Enter a valid ISO-8601 evaluation timestamp with a timezone, such as a UTC timestamp ending in Z." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_calculate_marketplace_commission", {
    p_product_id: productId,
    p_vendor_id: vendorId,
    p_line_total_kobo: lineTotalKobo,
    p_evaluated_at: new Date(evaluatedAtText).toISOString(),
  });
  if (error) {
    console.error("Unable to calculate an estimated marketplace commission.", error);
    if (error.code === "42501") return { error: "You are not authorized to use the commission calculator." };
    if (error.code === "PGRST202" || error.code === "42883") {
      return { error: "The commission calculator is unavailable. Confirm the commission foundation migration is installed." };
    }
    if (error.code === "P0002") return { error: "That product and vendor combination could not be found." };
    return { error: "The commission estimate could not be calculated. Check the inputs and database availability." };
  }

  const calculation = parseCommissionCalculation(data);
  if (!calculation) {
    console.error("The commission calculator returned an invalid result.", data);
    return { error: "The commission calculator returned an unexpected result." };
  }
  return { calculation };
}

export async function deactivateCommissionRuleAction(
  _previousState: CommissionDeactivationState,
  formData: FormData,
): Promise<CommissionDeactivationState> {
  await requirePermission("commission_rules.manage");

  const ruleId = readFormString(formData, "rule_id");
  const changeReason = readFormString(formData, "change_reason");
  if (!uuidPattern.test(ruleId)) return { error: "Enter a valid commission rule UUID." };
  if (changeReason.length < 1 || changeReason.length > 1000) {
    return { error: "Enter a change reason between 1 and 1,000 characters." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_deactivate_commission_rule", {
    p_rule_id: ruleId,
    p_change_reason: changeReason,
  });
  if (error) {
    console.error("Unable to deactivate the commission rule.", error);
    if (error.code === "42501") return { error: "You are not authorized to deactivate commission rules." };
    if (error.code === "PGRST202" || error.code === "42883") {
      return { error: "Rule deactivation is unavailable. Confirm the commission deactivation migration is installed." };
    }
    if (error.code === "P0002") return { error: "No active commission rule was found for that UUID." };
    if (error.code === "22023") return { error: "The rule cannot be deactivated in its current state." };
    return { error: "The commission rule could not be deactivated. Try again or check database availability." };
  }

  revalidatePath(commissionsPath);
  return { done: "The rule was deactivated. Its terms and version were preserved, and the change was recorded in rule history." };
}
