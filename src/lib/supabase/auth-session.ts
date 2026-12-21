const invalidSessionErrorCodes = new Set([
  "bad_jwt",
  "refresh_token_already_used",
  "refresh_token_not_found",
  "session_expired",
  "session_not_found",
  "user_not_found",
]);

export function isRecoverableAuthSessionError(error: unknown): boolean {
  if (
    typeof error !== "object" ||
    error === null ||
    !("name" in error) ||
    !("code" in error)
  ) {
    return false;
  }

  return (
    error.name === "AuthApiError" &&
    typeof error.code === "string" &&
    invalidSessionErrorCodes.has(error.code)
  );
}

export function isSupabaseAuthCookieName(name: string): boolean {
  return /^sb-.+-auth-token(?:\.\d+)?$/.test(name);
}
