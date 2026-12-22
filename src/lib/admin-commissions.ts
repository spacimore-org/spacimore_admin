const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maxSafeAmount = BigInt(Number.MAX_SAFE_INTEGER);

export type CommissionCalculation = {
  selectedRuleId: string | null;
  scopeType: "default" | "category" | "subcategory" | "vendor";
  scopeId: string | null;
  ruleVersion: number;
  commissionBps: number;
  grossLineTotalKobo: number;
  baseCommissionKobo: number;
  commissionKobo: number;
  vendorSubtotalKobo: number;
  minimumCommissionKobo: number;
  maximumCommissionKobo: number | null;
  minimumApplied: boolean;
  maximumApplied: boolean;
  lineTotalCapApplied: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeInteger(value: unknown, minimum = 0, maximum = Number.MAX_SAFE_INTEGER): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
    return null;
  }
  return value;
}

export function nairaToKobo(value: string): number | null {
  const amount = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!amount) return null;

  const naira = BigInt(amount[1]);
  const fractionalKobo = BigInt((amount[2] ?? "").padEnd(2, "0") || "0");
  const kobo = naira * BigInt(100) + fractionalKobo;
  return kobo <= maxSafeAmount ? Number(kobo) : null;
}

export function parseCommissionCalculation(value: unknown): CommissionCalculation | null {
  if (!isRecord(value)) return null;
  const scopeTypes = ["default", "category", "subcategory", "vendor"] as const;
  const scopeType = scopeTypes.find((candidate) => candidate === value.scope_type);
  const selectedRuleId = value.selected_rule_id;
  const scopeId = value.scope_id;
  const ruleVersion = safeInteger(value.rule_version);
  const commissionBps = safeInteger(value.commission_bps, 0, 10000);
  const grossLineTotalKobo = safeInteger(value.gross_line_total_kobo);
  const baseCommissionKobo = safeInteger(value.base_commission_kobo);
  const commissionKobo = safeInteger(value.commission_kobo);
  const vendorSubtotalKobo = safeInteger(value.vendor_subtotal_kobo);
  const minimumCommissionKobo = safeInteger(value.minimum_commission_kobo);
  const maximumCommissionKobo = value.maximum_commission_kobo === null
    ? null
    : safeInteger(value.maximum_commission_kobo);

  if (
    !scopeType
    || (selectedRuleId !== null && (typeof selectedRuleId !== "string" || !uuidPattern.test(selectedRuleId)))
    || (scopeId !== null && (typeof scopeId !== "string" || !uuidPattern.test(scopeId)))
    || (scopeType === "default" && scopeId !== null)
    || ruleVersion === null
    || commissionBps === null
    || grossLineTotalKobo === null
    || baseCommissionKobo === null
    || commissionKobo === null
    || vendorSubtotalKobo === null
    || minimumCommissionKobo === null
    || (value.maximum_commission_kobo !== null && maximumCommissionKobo === null)
    || typeof value.minimum_applied !== "boolean"
    || typeof value.maximum_applied !== "boolean"
    || typeof value.line_total_cap_applied !== "boolean"
  ) return null;

  return {
    selectedRuleId,
    scopeType,
    scopeId,
    ruleVersion,
    commissionBps,
    grossLineTotalKobo,
    baseCommissionKobo,
    commissionKobo,
    vendorSubtotalKobo,
    minimumCommissionKobo,
    maximumCommissionKobo,
    minimumApplied: value.minimum_applied,
    maximumApplied: value.maximum_applied,
    lineTotalCapApplied: value.line_total_cap_applied,
  };
}
