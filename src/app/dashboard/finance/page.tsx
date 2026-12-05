import Link from "next/link";
import { hasPermission, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { getPaidFinancialTotals } from "@/lib/admin-finance";

function formatAmount(amountKobo: number, currency: string = "NGN") {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

export default async function FinanceOverviewPage() {
  await requirePermission("finance.read");
  const [canReadOrders, canReadVendorEarnings] = await Promise.all([
    hasPermission("orders.read"),
    hasPermission("vendor_earnings.read"),
  ]);
  const supabase = await createClient();
  const { totals, error } = await getPaidFinancialTotals(supabase, !canReadOrders);
  if (error) console.error("Unable to load paid financial totals.", error);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Finance / Overview</p>
          <h1>Finance dashboard</h1>
          <p className="page-description">Platform revenue, commission, and vendor earnings overview.</p>
        </div>
        <span className="date-chip">{error || !totals ? "Unavailable" : `${totals.paidOrderCount.toLocaleString()} paid orders`}</span>
      </div>

      <section aria-labelledby="finance-metrics-title" className="overview-section">
        <div className="overview-section-heading">
          <div>
            <h2 id="finance-metrics-title">Financial summary</h2>
            <p>Calculated from successfully paid orders</p>
          </div>
        </div>
        <div className="metric-grid">
          <article className="metric-card">
            <h3>Total GMV</h3>
            <p className="metric-value">{error || !totals ? "—" : formatAmount(totals.gmvKobo)}</p>
            <p className="metric-note">Gross merchandise value from paid orders</p>
          </article>
          <article className="metric-card">
            <h3>Platform commission</h3>
            <p className="metric-value">{error || !totals ? "—" : formatAmount(totals.commissionKobo)}</p>
            <p className="metric-note">Spacimore&apos;s earnings</p>
          </article>
          <article className="metric-card">
            <h3>Vendor earnings</h3>
            <p className="metric-value">{error || !totals ? "—" : formatAmount(totals.vendorEarningsKobo)}</p>
            <p className="metric-note">Total seller earnings (not settled)</p>
          </article>
          <article className="metric-card">
            <h3>Paid orders</h3>
            <p className="metric-value">{error || !totals ? "—" : totals.paidOrderCount.toLocaleString()}</p>
            <p className="metric-note">Payment verified orders</p>
          </article>
        </div>
      </section>

      <div className="dashboard-panels">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Finance tools</h2>
              <p>Access detailed financial reports and analysis</p>
            </div>
          </div>
          <div className="panel-empty">
            <span className="overview-empty-icon" aria-hidden="true">💰</span>
            <h3>Vendor earnings report</h3>
            <p>View detailed earnings by vendor, filtered by date range and vendor type.</p>
            {canReadVendorEarnings ? (
              <Link className="overview-link" href="/dashboard/vendor-earnings">
                View vendor earnings <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Important notes</h2>
              <p>Key information about these figures</p>
            </div>
          </div>
          <div className="panel-empty">
            <span className="overview-empty-icon" aria-hidden="true">ℹ️</span>
            <ul className="finance-notes">
              <li>GMV and commission are calculated from orders marked as <code>payment_status = &apos;paid&apos;</code></li>
              <li>Vendor earnings reflect <code>vendor_subtotal_kobo</code> from order items, not actual payouts</li>
              <li>Commission snapshots in order items preserve the rate used at order time</li>
              <li>No settlement/payout records exist yet; all figures are unsettled</li>
              <li>Gateway success rate is unavailable because transaction-attempt history is not stored</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
