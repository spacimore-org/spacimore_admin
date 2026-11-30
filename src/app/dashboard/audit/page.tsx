import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function AuditLogPage() {
  await requirePermission("audit.read");
  const supabase = await createClient();
  const { data: entries, error } = await supabase
    .from("admin_audit_log")
    .select("id, actor_email, action, entity_type, entity_id, details, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) console.error("Unable to load audit log.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Security</p>
          <h1>Audit log</h1>
          <p className="page-description">A record of sensitive actions taken by admins. Showing the latest 100.</p>
        </div>
      </div>
      <section className="panel collection-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>When (UTC)</th><th>Admin</th><th>Action</th><th>Entity</th><th>Note</th></tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td className="collection-message" colSpan={5} role="alert">
                  The audit log is not available yet. Apply the admin foundation migration to the Supabase project.
                </td></tr>
              ) : entries?.length ? entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(entry.created_at))}</td>
                  <td>{entry.actor_email ?? "Unknown"}</td>
                  <td>{entry.action}</td>
                  <td>{entry.entity_type}{entry.entity_id ? ` · ${entry.entity_id.slice(0, 8)}` : ""}</td>
                  <td>{typeof entry.details?.note === "string" ? entry.details.note : "—"}</td>
                </tr>
              )) : (
                <tr><td className="collection-message" colSpan={5}>No admin actions recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
