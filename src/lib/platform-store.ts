import type { createClient } from "@/lib/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export type PlatformStore = {
  user_id: string;
  store_name: string;
};

function isPlatformStore(value: unknown): value is PlatformStore {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.user_id === "string" && typeof row.store_name === "string";
}

export async function loadPlatformStore(
  supabase: SupabaseClient,
): Promise<{ store: PlatformStore | null; error: unknown; migrationPending: boolean }> {
  const { data, error } = await supabase.rpc("admin_get_platform_store");
  if (error?.code === "PGRST202" || error?.code === "42883") {
    console.warn("SpaciMore Official Store is unavailable until its database migration is applied.", error);
    return { store: null, error: null, migrationPending: true };
  }
  if (error) return { store: null, error, migrationPending: false };
  if (!Array.isArray(data) || data.length > 1 || (data.length === 1 && !isPlatformStore(data[0]))) {
    return { store: null, error: new Error("Platform store lookup returned an invalid result."), migrationPending: false };
  }
  return { store: data.length === 1 ? data[0] : null, error: null, migrationPending: false };
}
