export const staffRoles = [
  "super_admin",
  "operations",
  "finance",
  "vendor_manager",
  "catalog_manager",
  "customer_support",
  "moderator",
  "support",
] as const;

export type StaffRole = (typeof staffRoles)[number];
export type CommissionPermission =
  | "commission_rules.read"
  | "commission_rules.manage"
  | "commission_reports.read";

export function commissionPermissionsForRole(role: StaffRole | null): CommissionPermission[] {
  if (role === "super_admin") {
    return ["commission_rules.read", "commission_rules.manage", "commission_reports.read"];
  }
  if (role === "finance") {
    return ["commission_rules.read", "commission_reports.read"];
  }
  return [];
}

export function parsePermissionList<T extends string>(
  value: unknown,
  allowedPermissions: readonly T[],
): T[] | null {
  if (!Array.isArray(value)) return null;

  const permissions: T[] = [];
  for (const candidate of value) {
    const permission = typeof candidate === "string"
      ? allowedPermissions.find((allowed) => allowed === candidate)
      : undefined;
    if (!permission) return null;
    if (!permissions.includes(permission)) permissions.push(permission);
  }
  return permissions;
}

type RpcResult = {
  data: unknown;
  error: unknown;
};

type RpcQuery = () => Promise<RpcResult>;

function isStaffRole(value: unknown): value is StaffRole {
  return staffRoles.some((role) => role === value);
}

export async function getActiveStaffRole(query: RpcQuery): Promise<StaffRole | null> {
  let result: RpcResult;
  try {
    result = await query();
  } catch (error) {
    console.error("Unable to verify the current staff role.", error);
    return null;
  }

  if (result.error !== null) {
    console.error("Unable to verify the current staff role.", result.error);
    return null;
  }

  return isStaffRole(result.data) ? result.data : null;
}

export async function permissionGranted(query: RpcQuery): Promise<boolean> {
  let result: RpcResult;
  try {
    result = await query();
  } catch (error) {
    console.error("Unable to verify the requested staff permission.", error);
    return false;
  }

  if (result.error !== null) {
    console.error("Unable to verify the requested staff permission.", result.error);
    return false;
  }

  return result.data === true;
}
