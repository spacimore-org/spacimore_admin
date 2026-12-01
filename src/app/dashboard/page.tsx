import Link from "next/link";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const user = await requireAdmin();
  const canReadAccounts = can(user, "users.read");
  const canReadOrders = can(user, "orders.read");
  const supabase = await createClient();
  const [accountsResult, ordersResult] = await Promise.all([
    canReadAccounts
      ? supabase
          .from("admin_user_directory")
          .select("id", { count: "exact", head: true })
      : Promise.resolve({ count: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: null, error: null }),
  ]);
  const { count, error } = accountsResult;
  const { count: orderCount, error: ordersError } = ordersResult;

  if (error) {
    console.error("Unable to load the admin user count.", error);
  }
  if (ordersError) console.error("Unable to load the admin order count.", ordersError);

  const hasAccountCount = canReadAccounts && !error && count !== null;
  const hasOrderCount = canReadOrders && !ordersError && orderCount !== null;
  const accountNote = !canReadAccounts
    ? "Restricted to support and administrators"
    : hasAccountCount ? "Marketplace user directory" : "User directory unavailable";
  const orderNote = !canReadOrders
    ? "Restricted to operations staff"
    : hasOrderCount ? "Marketplace orders" : "Orders unavailable";
  const metrics = [
    { label: "Registered accounts", value: hasAccountCount ? count.toLocaleString() : "—", note: accountNote, href: canReadAccounts ? "/dashboard/users" : undefined },
    { label: "Orders", value: hasOrderCount ? orderCount.toLocaleString() : "—", note: orderNote, href: canReadOrders ? "/dashboard/orders" : undefined },
    { label: "Products", value: "—", note: "Products not connected", href: "/dashboard/products" },
    { label: "Revenue", value: "—", note: "Sales data not connected" },
  ];

  return (
    <div className="page-content dashboard-overview">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Overview</p>
          <h1>Dashboard overview</h1>
          <p className="page-description">Your marketplace activity and operational tools in one place.</p>
        </div>
        <span className="date-chip">Admin workspace</span>
      </div>

      <section aria-labelledby="overview-metrics-title" className="overview-section">
        <div className="overview-section-heading">
          <div><h2 id="overview-metrics-title">Marketplace overview</h2><p>All-time figures where available</p></div>
        </div>
        <div className="metric-grid">
          {metrics.map((metric) => (
            <article className="metric-card" key={metric.label}>
              <h3>{metric.label}</h3>
              <p className="metric-value">{metric.value}</p>
              <p className="metric-note">{metric.note}</p>
              {metric.href && <Link className="metric-link" href={metric.href}>View {metric.label.toLowerCase()} <span aria-hidden="true">→</span></Link>}
            </article>
          ))}
        </div>
      </section>

      <div className="dashboard-panels">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div><h2>Order management</h2><p>Monitor marketplace orders</p></div>
            <span className="panel-badge">{hasOrderCount ? "Connected" : canReadOrders ? "Unavailable" : "Restricted"}</span>
          </div>
          <div className="panel-empty">
            <span className="overview-empty-icon" aria-hidden="true">▤</span>
            <h3>{hasOrderCount ? `${orderCount.toLocaleString()} marketplace orders` : "Order data is not available"}</h3>
            <p>The Operations queue shows recent orders and their current status.</p>
            {canReadOrders && <Link className="overview-link" href="/dashboard/orders">Open order queue <span aria-hidden="true">→</span></Link>}
          </div>
        </section>
        <section className="panel setup-panel">
          <h2>Workspace status</h2>
          <p>Data availability across your admin tools.</p>
          <ul className="workspace-list">
            <li><span>User directory</span><strong className={hasAccountCount ? "status-available" : "status-unavailable"}>{!canReadAccounts ? "Restricted" : hasAccountCount ? "Available" : "Unavailable"}</strong></li>
            <li><span>Orders</span><strong className={hasOrderCount ? "status-available" : "status-unavailable"}>{!canReadOrders ? "Restricted" : hasOrderCount ? "Available" : "Unavailable"}</strong></li>
            <li><span>Products</span><strong className="status-unavailable">Not connected</strong></li>
            <li><span>Sales &amp; revenue</span><strong className="status-unavailable">Not connected</strong></li>
          </ul>
          {canReadAccounts && <Link className="overview-link" href="/dashboard/users">Open user directory <span aria-hidden="true">→</span></Link>}
        </section>
      </div>
    </div>
  );
}
