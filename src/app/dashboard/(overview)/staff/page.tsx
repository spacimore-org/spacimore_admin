import { inviteStaffAction, assignStaffRoleAction, reactivateStaffAction, suspendStaffAction } from "./actions";
import { staffRoles, type StaffRole } from "@/lib/auth/authorization";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

type StaffStatus = "active" | "suspended" | "pending_invite";

type StaffMember = {
  id: string;
  email: string | null;
  role: StaffRole;
  suspended: boolean;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  status: StaffStatus;
};

type StaffAuditEntry = {
  id: number;
  actor_email: string | null;
  action: string;
  entity_id: string | null;
  details: unknown;
  created_at: string;
};

const staffStatuses: StaffStatus[] = ["active", "suspended", "pending_invite"];

function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && staffRoles.some((role) => role === value);
}

function isStaffMember(value: unknown): value is StaffMember {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const member = value as Record<string, unknown>;
  return typeof member.id === "string"
    && (typeof member.email === "string" || member.email === null)
    && isStaffRole(member.role)
    && typeof member.suspended === "boolean"
    && typeof member.created_at === "string"
    && (typeof member.email_confirmed_at === "string" || member.email_confirmed_at === null)
    && (typeof member.last_sign_in_at === "string" || member.last_sign_in_at === null)
    && staffStatuses.some((status) => status === member.status);
}

function parseStaffMembers(value: unknown): StaffMember[] | null {
  if (!Array.isArray(value) || !value.every(isStaffMember)) return null;
  return value;
}

function isStaffAuditEntry(value: unknown): value is StaffAuditEntry {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === "number"
    && (typeof entry.actor_email === "string" || entry.actor_email === null)
    && typeof entry.action === "string"
    && (typeof entry.entity_id === "string" || entry.entity_id === null)
    && typeof entry.created_at === "string";
}

function auditSummary(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "—";
  const details = value as Record<string, unknown>;
  const previousRole = typeof details.previous_role === "string" ? details.previous_role : null;
  const role = typeof details.role === "string" ? details.role : null;
  if (previousRole && role) return `${previousRole} → ${role}`;
  if (role) return `Role: ${role}`;
  return "—";
}

function roleLabel(role: StaffRole) {
  return role.replaceAll("_", " ");
}

function statusMessage(value: string | undefined) {
  const messages: Record<string, string> = {
    invited: "Invitation sent. The account stays inactive until the staff member confirms their email.",
    "role-updated": "Staff role updated.",
    suspended: "Staff account suspended.",
    reactivated: "Staff account reactivated.",
  };
  return value ? messages[value] ?? null : null;
}

function errorMessage(value: string | undefined) {
  const messages: Record<string, string> = {
    "invalid-email": "Enter a valid email address.",
    "invalid-role": "Choose a supported staff role.",
    "invalid-staff": "The selected staff account is invalid.",
    "invite-not-configured": "Staff invitations are unavailable until the server-side Supabase service key is configured.",
    "email-exists": "That email already has a Supabase account. Invite a new staff email or contact an administrator to review the existing account.",
    "invite-failed": "The invitation could not be sent. Check the Supabase Auth configuration and try again.",
    "invite-cleanup-failed": "Role assignment failed and the pending invited account could not be removed. Review it in Supabase Auth before retrying.",
    "role-assignment-failed": "The invitation was rolled back because the staff role could not be assigned.",
    "role-update-failed": "The staff role could not be changed. Verify the account status and try again.",
    "last-super-admin": "The last active super admin cannot be demoted or suspended.",
    "suspend-failed": "The staff account could not be suspended.",
    "reactivate-failed": "The staff account could not be reactivated.",
  };
  return value ? messages[value] ?? "The staff action could not be completed." : null;
}

export default async function StaffManagementPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
    staff_error?: string;
    staff_notice?: string;
  }>;
}) {
  const user = await requirePermission("staff.read");
  const { q, role, status, staff_error, staff_notice } = await searchParams;
  const search = q?.trim().slice(0, 100) ?? "";
  const activeRole = staffRoles.find((candidate) => candidate === role) ?? null;
  const activeStatus = staffStatuses.find((candidate) => candidate === status) ?? null;
  const supabase = await createClient();
  const [staffResult, auditResult, canManage] = await Promise.all([
    supabase.rpc("admin_list_staff", {
      p_search: search || null,
      p_role: activeRole,
      p_status: activeStatus,
    }),
    supabase
      .from("admin_audit_log")
      .select("id, actor_email, action, entity_id, details, created_at")
      .eq("entity_type", "staff")
      .order("created_at", { ascending: false })
      .limit(50),
    hasPermission("staff.manage"),
  ]);
  const staff = parseStaffMembers(staffResult.data);
  const auditEntries = (auditResult.data ?? []).filter(isStaffAuditEntry);
  const staffError = errorMessage(staff_error);
  const notice = statusMessage(staff_notice);

  if (staffResult.error) console.error("Unable to load staff accounts.", staffResult.error);
  if (auditResult.error) console.error("Unable to load staff audit history.", auditResult.error);
  if (!staffResult.error && staff === null) {
    console.error("The staff-list RPC returned an invalid result.", staffResult.data);
  }
  if (auditResult.data && auditEntries.length !== auditResult.data.length) {
    console.error("The staff-audit query returned one or more invalid entries.");
  }
  if (!auditResult.error && auditResult.data === null) {
    console.error("The staff-audit query returned no result payload.");
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Platform / Access</p>
          <h1>Staff &amp; access</h1>
          <p className="page-description">Invite staff, assign roles, suspend or reactivate accounts, and review access changes.</p>
        </div>
        <span className="date-chip">{staffResult.error || staff === null ? "Unavailable" : `${staff.length} staff accounts`}</span>
      </div>

      {staffError ? <p className="error-message" role="alert">{staffError}</p> : null}
      {notice ? <p className="order-queue-note" role="status">{notice}</p> : null}

      {canManage ? (
        <section aria-labelledby="invite-staff-title" className="panel shipment-partner-create">
          <div className="panel-heading">
            <div>
              <h2 id="invite-staff-title">Invite staff</h2>
              <p>Send an email invitation. Staff access remains inactive until the invitee confirms their email.</p>
            </div>
          </div>
          <form action={inviteStaffAction} className="shipment-action-form staff-invite-form">
            <label>
              Work email
              <input autoComplete="email" maxLength={254} name="email" required type="email" />
            </label>
            <label>
              Role
              <select defaultValue="" name="role" required>
                <option disabled value="">Choose a role</option>
                {staffRoles.map((staffRole) => (
                  <option key={staffRole} value={staffRole}>{roleLabel(staffRole)}</option>
                ))}
              </select>
            </label>
            <button className="btn-primary" type="submit">Send invitation</button>
          </form>
        </section>
      ) : null}

      <form action="/dashboard/staff" className="shipment-filter-form staff-filter-form" role="search">
        <label>
          Search email
          <input defaultValue={search} maxLength={100} name="q" placeholder="Search staff email" type="search" />
        </label>
        <label>
          Role
          <select defaultValue={activeRole ?? ""} name="role">
            <option value="">All roles</option>
            {staffRoles.map((staffRole) => (
              <option key={staffRole} value={staffRole}>{roleLabel(staffRole)}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select defaultValue={activeStatus ?? ""} name="status">
            <option value="">All statuses</option>
            {staffStatuses.map((staffStatus) => (
              <option key={staffStatus} value={staffStatus}>{staffStatus.replaceAll("_", " ")}</option>
            ))}
          </select>
        </label>
        <button className="btn-primary" type="submit">Filter staff</button>
      </form>

      <section aria-labelledby="staff-list-title" className="panel collection-panel">
        <div className="panel-heading">
          <div>
            <h2 id="staff-list-title">Staff accounts</h2>
            <p>Roles and account status are enforced by Supabase, not just this screen.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last sign-in</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {staffResult.error || staff === null ? (
                <tr>
                  <td className="collection-message" colSpan={5} role="alert">
                    Staff accounts are unavailable. Apply the canonical admin staff security and staff workspace access migrations.
                  </td>
                </tr>
              ) : staff.length ? staff.map((member) => (
                <tr key={member.id}>
                  <td>{member.email ?? "Email unavailable"}</td>
                  <td className="staff-role">{roleLabel(member.role)}</td>
                  <td><span className={`user-status staff-status-${member.status}`}>{member.status.replaceAll("_", " ")}</span></td>
                  <td>{member.last_sign_in_at
                    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(member.last_sign_in_at))
                    : "Never"}</td>
                  <td>
                    {canManage ? (
                      <div className="staff-row-actions">
                        {member.status !== "suspended" && member.id !== user.id ? (
                          <form action={assignStaffRoleAction} className="staff-role-form">
                            <input name="staff_id" type="hidden" value={member.id} />
                            <label className="sr-only" htmlFor={`role-${member.id}`}>Change role for {member.email ?? "staff member"}</label>
                            <select defaultValue={member.role} id={`role-${member.id}`} name="role">
                              {staffRoles.map((staffRole) => (
                                <option key={staffRole} value={staffRole}>{roleLabel(staffRole)}</option>
                              ))}
                            </select>
                            <button className="btn-secondary" type="submit">Update role</button>
                          </form>
                        ) : null}
                        {member.id !== user.id ? (
                          member.suspended ? (
                            <form action={reactivateStaffAction}>
                              <input name="staff_id" type="hidden" value={member.id} />
                              <button className="btn-secondary" type="submit">Reactivate</button>
                            </form>
                          ) : (
                            <form action={suspendStaffAction}>
                              <input name="staff_id" type="hidden" value={member.id} />
                              <button className="btn-secondary" type="submit">Suspend</button>
                            </form>
                          )
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                </tr>
              )) : (
                <tr><td className="collection-message" colSpan={5}>No staff accounts match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="staff-audit-title" className="panel collection-panel">
        <div className="panel-heading">
          <div>
            <h2 id="staff-audit-title">Recent staff access changes</h2>
            <p>Latest 50 role, invitation, suspension, and reactivation events.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>When (UTC)</th><th>Changed by</th><th>Action</th><th>Staff account</th><th>Role change</th></tr>
            </thead>
            <tbody>
              {auditResult.error ? (
                <tr><td className="collection-message" colSpan={5} role="alert">Staff audit history could not be loaded.</td></tr>
              ) : auditEntries.length ? auditEntries.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(entry.created_at))}</td>
                  <td>{entry.actor_email ?? "Unknown"}</td>
                  <td>{entry.action}</td>
                  <td>{entry.entity_id ?? "Unknown"}</td>
                  <td>{auditSummary(entry.details)}</td>
                </tr>
              )) : (
                <tr><td className="collection-message" colSpan={5}>No staff access changes have been recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
