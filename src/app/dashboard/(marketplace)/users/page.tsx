import { AdminListSearch } from "@/components/admin-list-search";
import { requirePermission } from "@/lib/auth/permissions";
import { adminSearchPattern, normalizeAdminSearchQuery } from "@/lib/admin-search";
import { createClient } from "@/lib/supabase/server";

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requirePermission("users.read");
  const { q } = await searchParams;
  const search = normalizeAdminSearchQuery(q);
  const supabase = await createClient();
  let users: Array<{
    id: string;
    email: string | null;
    first_name: string | null;
    last_name: string | null;
    email_confirmed_at: string | null;
    created_at: string;
  }> | null = null;
  let error: { code?: string } | null = null;

  if (search) {
    const pattern = adminSearchPattern(search);
    const results = await Promise.all([
      supabase.from("admin_user_directory").select("id, email, first_name, last_name, email_confirmed_at, created_at").eq("account_role", "buyer").ilike("email", pattern).order("created_at", { ascending: false }).limit(100),
      supabase.from("admin_user_directory").select("id, email, first_name, last_name, email_confirmed_at, created_at").eq("account_role", "buyer").ilike("first_name", pattern).order("created_at", { ascending: false }).limit(100),
      supabase.from("admin_user_directory").select("id, email, first_name, last_name, email_confirmed_at, created_at").eq("account_role", "buyer").ilike("last_name", pattern).order("created_at", { ascending: false }).limit(100),
    ]);
    const failedResult = results.find((result) => result.error);
    if (failedResult?.error) error = failedResult.error;
    else {
      const uniqueUsers = new Map<string, NonNullable<typeof results[number]["data"]>[number]>();
      for (const result of results) {
        for (const user of result.data ?? []) uniqueUsers.set(user.id, user);
      }
      users = [...uniqueUsers.values()].sort((first, second) =>
        second.created_at.localeCompare(first.created_at),
      );
    }
  } else {
    const result = await supabase
      .from("admin_user_directory")
      .select("id, email, first_name, last_name, email_confirmed_at, created_at")
      .eq("account_role", "buyer")
      .order("created_at", { ascending: false });
    users = result.data;
    error = result.error;
  }

  if (error) {
    console.error("Unable to load the admin user directory.", error);
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Customers</p>
          <h1>Customers</h1>
          <p className="page-description">View registered marketplace customers and their verification status.</p>
        </div>
        <span className="date-chip">{error ? "Unavailable" : `${users?.length ?? 0} accounts`}</span>
      </div>
      <AdminListSearch action="/dashboard/users" placeholder="Search customers by name or email" query={search} />
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {error ? (
                <tr>
                  <td className="collection-message" colSpan={4} role="alert">
                    {error.code === "PGRST205" || error.code === "42P01"
                      ? "The user directory is not set up yet. Apply the Supabase migration to get started."
                      : "Users could not be loaded. Check your connection and try again."}
                  </td>
                </tr>
              ) : users?.length ? (
                users.map((user) => {
                  const name = [user.first_name, user.last_name].filter(Boolean).join(" ");

                  return (
                    <tr key={user.id}>
                      <td>{name || user.email || "—"}</td>
                      <td>{user.email || "—"}</td>
                      <td>{formatJoinedDate(user.created_at)}</td>
                      <td>
                        <span className={`user-status${user.email_confirmed_at ? " user-status-verified" : " user-status-pending"}`}>
                          {user.email_confirmed_at ? "Verified" : "Pending"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="collection-message" colSpan={4}>
                    {search ? "No marketplace customers match this search." : "No marketplace accounts found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
