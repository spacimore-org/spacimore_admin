import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("admin_user_directory")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("Unable to load the admin user count.", error);
  }

  const metrics = [
    { label: "Registered accounts", value: error || count === null ? "—" : count.toLocaleString(), note: error || count === null ? "User directory unavailable" : "Marketplace user directory", href: "/dashboard/users" },
    { label: "Orders", value: "—", note: "Orders not connected", href: "/dashboard/orders" },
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
            <div><h2>Order management</h2><p>Monitor and fulfill marketplace orders</p></div>
            <span className="panel-badge">Not connected</span>
          </div>
          <div className="panel-empty">
            <span className="overview-empty-icon" aria-hidden="true">▤</span>
            <h3>Order data is not connected</h3>
            <p>Order details and fulfillment activity will be available when an orders backend is connected.</p>
            <Link className="overview-link" href="/dashboard/orders">View orders page <span aria-hidden="true">→</span></Link>
          </div>
        </section>
        <section className="panel setup-panel">
          <h2>Workspace status</h2>
          <p>Data availability across your admin tools.</p>
          <ul className="workspace-list">
            <li><span>User directory</span><strong className={error || count === null ? "status-unavailable" : "status-available"}>{error || count === null ? "Unavailable" : "Available"}</strong></li>
            <li><span>Orders</span><strong className="status-unavailable">Not connected</strong></li>
            <li><span>Products</span><strong className="status-unavailable">Not connected</strong></li>
            <li><span>Sales &amp; revenue</span><strong className="status-unavailable">Not connected</strong></li>
          </ul>
          <Link className="overview-link" href="/dashboard/users">Open user directory <span aria-hidden="true">→</span></Link>
        </section>
      </div>
    </div>
  );
}
