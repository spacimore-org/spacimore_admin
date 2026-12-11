export function normalizeAdminSearchQuery(value: string | null | undefined) {
  return value?.trim().replace(/\s+/g, " ").slice(0, 100) ?? "";
}

export function adminSearchPattern(value: string) {
  return `%${value.replace(/[\\%_*]/g, "\\$&")}%`;
}
