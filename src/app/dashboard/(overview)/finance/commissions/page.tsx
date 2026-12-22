import { CommissionCalculator, CommissionRuleDeactivationForm } from "@/components/commission-management-tools";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function CommissionManagementPage() {
  await requirePermission("commission_rules.read");
  const [canManage, supabase] = await Promise.all([
    hasPermission("commission_rules.manage"),
    createClient(),
  ]);
  const [rulesResult, historyResult] = await Promise.all([
    supabase
      .from("commission_rules")
      .select("id, scope_type, scope_id, commission_bps, minimum_commission_kobo, maximum_commission_kobo, effective_start_at, effective_end_at, is_active, version, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("commission_rule_history")
      .select("id, rule_id, operation, previous_values, new_values, previous_effective_start_at, previous_effective_end_at, new_effective_start_at, new_effective_end_at, previous_is_active, new_is_active, actor_id, change_reason, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (rulesResult.error) console.error("Unable to read commission rules.", rulesResult.error);
  if (historyResult.error) console.error("Unable to read commission rule history.", historyResult.error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Finance &amp; Accounts / Commission Management</p>
          <h1>Commission management</h1>
          <p className="page-description">Review the commission engine and calculate a non-binding estimate.</p>
        </div>
        <span className="date-chip">Rule data unavailable</span>
      </div>

      <section aria-label="Commission rule overview" className="metric-grid">
        {[
          "Current default rate",
          "Active rules",
          "Scheduled future rules",
          "Inactive rules",
          "Vendor overrides",
          "Category and subcategory rules",
        ].map((label) => (
          <article className="metric-card" key={label}>
            <h2>{label}</h2>
            <p className="metric-value">Unavailable</p>
            <p className="metric-note">The database does not grant this app read access to commission rules.</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="commission-rules-title" className="panel collection-panel">
        <div className="panel-heading">
          <div>
            <h2 id="commission-rules-title">Commission rules</h2>
            <p>Scope names, rule filters, and pagination require authorized rule-table reads.</p>
          </div>
        </div>
        <p className="collection-message" role="status">
          {rulesResult.error
            ? "Rule listing is unavailable: the commission foundation migration revokes table access and provides no read RPC."
            : `${rulesResult.data?.length ?? 0} rules were returned, but a permissioned listing contract is not configured.`}
        </p>
      </section>

      <CommissionCalculator />

      {canManage ? <CommissionRuleDeactivationForm /> : null}

      <section aria-labelledby="commission-history-title" className="panel collection-panel">
        <div className="panel-heading">
          <div>
            <h2 id="commission-history-title">Recent rule changes</h2>
            <p>Append-only history includes previous and new terms, actor, reason, and activation status.</p>
          </div>
        </div>
        <p className="collection-message" role="status">
          {historyResult.error
            ? "Rule history is unavailable: the database revokes direct history-table access and exposes no read RPC."
            : `${historyResult.data?.length ?? 0} history entries were returned, but a permissioned history-view contract is not configured.`}
        </p>
      </section>
    </div>
  );
}
