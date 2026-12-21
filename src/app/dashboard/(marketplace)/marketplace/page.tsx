import Link from "next/link";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getPaidFinancialTotals } from "@/lib/admin-finance";
import { createClient } from "@/lib/supabase/server";
import {
  BadgeCheck,
  BarChart3,
  ClipboardList,
  Package,
  PackageCheck,
  Building2,
  UsersRound,
} from "lucide-react";

function formatAmount(amountKobo: number, currency: string = "NGN") {
  const amount = amountKobo / 100;
  if (currency === "NGN") {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("en")} ${currency}`;
}

function vendorName(vendor: {
  store_name: string | null;
  business_name: string | null;
  legal_full_name: string | null;
}) {
  return vendor.store_name || vendor.business_name || vendor.legal_full_name || "Vendor";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

type DashboardCounts = {
  orderCount: number;
  paidOrderCount: number;
  pendingOrderCount: number;
  fulfillmentAttentionCount: number;
  stockConflictCount: number;
  vendorAppCount: number;
  customerCount: number;
  productCount: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCount(value: unknown) {
  const count = typeof value === "number" ? value : Number.NaN;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function parseDashboardCounts(value: unknown): DashboardCounts | null {
  if (!isRecord(value)) return null;
  const orderCount = readCount(value.orderCount);
  const paidOrderCount = readCount(value.paidOrderCount);
  const pendingOrderCount = readCount(value.pendingOrderCount);
  const fulfillmentAttentionCount = readCount(value.fulfillmentAttentionCount);
  const stockConflictCount = readCount(value.stockConflictCount);
  const vendorAppCount = readCount(value.vendorAppCount);
  const customerCount = readCount(value.customerCount);
  const productCount = readCount(value.productCount);
  if (
    orderCount === null
    || paidOrderCount === null
    || pendingOrderCount === null
    || fulfillmentAttentionCount === null
    || stockConflictCount === null
    || vendorAppCount === null
    || customerCount === null
    || productCount === null
  ) return null;
  return {
    orderCount,
    paidOrderCount,
    pendingOrderCount,
    fulfillmentAttentionCount,
    stockConflictCount,
    vendorAppCount,
    customerCount,
    productCount,
  };
}

export default async function DashboardPage() {
  await requireAdmin();
  const [
    canReadOrders,
    canReadFinance,
    canReadVendorEarnings,
    canReadVendors,
    canReadProducts,
    canReadShipments,
    canReadCustomers,
  ] = await Promise.all([
    hasPermission("orders.read"),
    hasPermission("finance.read"),
    hasPermission("vendor_earnings.read"),
    hasPermission("vendors.read"),
    hasPermission("products.read"),
    hasPermission("shipments.read"),
    hasPermission("users.read"),
  ]);
  const supabase = await createClient();

  const [
    financeResult,
    dashboardCountsResult,
    pendingProductsResult,
    recentOrdersResult,
    recentVendorAppsResult,
  ] = await Promise.all([
    canReadFinance || canReadVendorEarnings
      ? getPaidFinancialTotals(supabase)
      : Promise.resolve({ totals: null, error: null }),
    supabase.rpc("admin_get_marketplace_dashboard_counts"),
    canReadProducts
      ? supabase.from("products").select("id, name, created_at").eq("status", "pending")
        .order("created_at", { ascending: false }).limit(6)
      : Promise.resolve({ data: null, error: null }),
    canReadOrders
      ? supabase.from("orders")
        .select("id, status, payment_status, stock_conflict, total_kobo, currency, created_at")
        .order("created_at", { ascending: false })
        .limit(6)
      : Promise.resolve({ data: null, error: null }),
    canReadVendors
      ? supabase.from("vendor_profiles")
        .select("user_id, seller_type, store_name, business_name, legal_full_name, created_at")
        .eq("verification_status", "pending")
        .eq("onboarding_status", "submitted")
        .order("created_at", { ascending: false })
        .limit(6)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const dashboardCounts = dashboardCountsResult.error
    ? null
    : parseDashboardCounts(dashboardCountsResult.data);
  const dashboardCountsError = dashboardCountsResult.error
    ?? (dashboardCounts ? null : new Error("Marketplace dashboard counts returned an invalid result."));
  if (dashboardCountsError) console.error("Unable to load marketplace dashboard counts.", dashboardCountsError);
  if (financeResult.error) console.error("Unable to load dashboard financial totals.", financeResult.error);
  if (recentOrdersResult.error) console.error("Unable to load recent orders.", recentOrdersResult.error);
  if (recentVendorAppsResult.error) console.error("Unable to load recent vendor applications.", recentVendorAppsResult.error);
  if (pendingProductsResult.error) console.error("Unable to load pending products for dashboard approvals.", pendingProductsResult.error);

  const orderCount = dashboardCounts?.orderCount ?? null;
  const paidOrderCount = dashboardCounts?.paidOrderCount ?? null;
  const pendingOrderCount = dashboardCounts?.pendingOrderCount ?? null;
  const fulfillmentAttentionCount = dashboardCounts?.fulfillmentAttentionCount ?? null;
  const stockConflictCount = dashboardCounts?.stockConflictCount ?? null;
  const vendorAppCount = dashboardCounts?.vendorAppCount ?? null;
  const customerCount = dashboardCounts?.customerCount ?? null;
  const productCount = dashboardCounts?.productCount ?? null;
  const ordersError = dashboardCountsError;
  const paidOrdersError = dashboardCountsError;
  const pendingOrdersError = dashboardCountsError;
  const fulfillmentAttentionError = dashboardCountsError;
  const stockConflictError = dashboardCountsError;
  const vendorAppError = dashboardCountsError;
  const customersError = dashboardCountsError;
  const productError = dashboardCountsError;
  const financialTotals = financeResult.totals;
  const recentOrders = recentOrdersResult.data ?? [];
  const recentVendorApps = recentVendorAppsResult.data ?? [];
  const pendingProducts = pendingProductsResult.data ?? [];
  const chartOrders = recentOrders
    .filter((order) => ["paid", "partially_refunded"].includes(order.payment_status) && order.currency === "NGN")
    .slice()
    .reverse();
  const chartAmounts = chartOrders.map((order) => Number(order.total_kobo) / 100);
  const chartMinimum = Math.min(...chartAmounts);
  const chartMaximum = Math.max(...chartAmounts);
  const chartPoints = chartOrders.map((order, index) => {
    const x = chartOrders.length === 1 ? 500 : 32 + (index / (chartOrders.length - 1)) * 936;
    const amount = Number(order.total_kobo) / 100;
    const y = chartMaximum === chartMinimum
      ? 105
      : 190 - ((amount - chartMinimum) / (chartMaximum - chartMinimum)) * 150;
    return { order, x, y };
  });
  const chartLine = chartPoints.map(({ x, y }, index) => `${index ? "L" : "M"}${x},${y}`).join(" ");
  const chartArea = chartPoints.length
    ? `${chartLine} L${chartPoints[chartPoints.length - 1].x},220 L${chartPoints[0].x},220 Z`
    : "";
  const pendingApprovals = [
    ...recentVendorApps.map((vendor) => ({
      id: vendor.user_id,
      type: "Vendor",
      name: vendorName(vendor),
      createdAt: vendor.created_at,
      href: `/dashboard/vendors/${vendor.user_id}`,
    })),
    ...pendingProducts.map((product) => ({
      id: product.id,
      type: "Product",
      name: product.name,
      createdAt: product.created_at,
      href: "/dashboard/products?status=pending",
    })),
  ].sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));

  const metrics = [
    {
      label: "Marketplace sales after returns",
      value: !canReadFinance || financeResult.error || !financialTotals ? "—" : formatAmount(financialTotals.gmvKobo),
      note: "Completed item-return refunds deducted; delivery excluded",
      href: canReadOrders ? "/dashboard/orders" : undefined,
      icon: BarChart3,
    },
    {
      label: "Total orders",
      value: !canReadOrders || ordersError || orderCount === null ? "—" : orderCount.toLocaleString(),
      note: "All marketplace orders",
      href: canReadOrders ? "/dashboard/orders" : undefined,
      icon: ClipboardList,
    },
    {
      label: "Payment-verified orders",
      value: !canReadOrders || paidOrdersError || paidOrderCount === null ? "—" : paidOrderCount.toLocaleString(),
      note: "Includes partially refunded orders",
      href: canReadOrders ? "/dashboard/orders" : undefined,
      icon: BadgeCheck,
    },
    {
      label: "Pending orders",
      value: !canReadOrders || pendingOrdersError || pendingOrderCount === null ? "—" : pendingOrderCount.toLocaleString(),
      note: "Order status pending",
      href: canReadOrders ? "/dashboard/orders?status=pending" : undefined,
      icon: ClipboardList,
    },
    {
      label: "Fulfillment attention",
      value: !canReadOrders || fulfillmentAttentionError || fulfillmentAttentionCount === null ? "—" : fulfillmentAttentionCount.toLocaleString(),
      note: "Paid orders awaiting fulfillment or with stock conflicts",
      href: canReadOrders ? "/dashboard/orders" : undefined,
      icon: PackageCheck,
    },
    {
      label: "Vendor applications",
      value: !canReadVendors || vendorAppError || vendorAppCount === null ? "—" : vendorAppCount.toLocaleString(),
      note: "Awaiting review",
      href: canReadVendors ? "/dashboard/vendors?status=pending" : undefined,
      icon: Building2,
    },
    {
      label: "Products awaiting approval",
      value: !canReadProducts || productError || productCount === null ? "—" : productCount.toLocaleString(),
      note: "Pending product review",
      href: canReadProducts ? "/dashboard/products?status=pending" : undefined,
      icon: Package,
    },
    {
      label: "Customers",
      value: !canReadCustomers || customersError || customerCount === null ? "—" : customerCount.toLocaleString(),
      note: "Registered buyer accounts",
      href: canReadCustomers ? "/dashboard/users" : undefined,
      icon: UsersRound,
    },
    {
      label: "Vendor earnings",
      value: !canReadVendorEarnings || financeResult.error || !financialTotals ? "—" : formatAmount(financialTotals.vendorEarningsKobo),
      note: "External earnings after completed returns; not payouts",
      href: canReadVendorEarnings ? "/dashboard/vendor-earnings" : undefined,
      icon: BarChart3,
    },
  ];

  return (
    <div className="page-content dashboard-overview">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SpaciMore Marketplace</p>
          <h1>Marketplace Dashboard</h1>
          <p className="page-description">Manage marketplace customers, vendors, products and operations.</p>
        </div>
        <Link className="overview-link" href="/dashboard">SpaciMore Overview <span aria-hidden="true">→</span></Link>
      </div>

      <section aria-labelledby="marketplace-metrics-title" className="overview-section">
        <div className="overview-section-heading">
          <div><h2 id="marketplace-metrics-title">Marketplace overview</h2><p>Live financial and operational metrics</p></div>
        </div>
        <div className="metric-grid" id="marketplace-metrics">
          {metrics.map((metric, index) => {
            const Icon = metric.icon;
            return (
              <article className={`metric-card metric-card-${index % 5}`} key={metric.label}>
                <div className="metric-card-top">
                  <h3>{metric.label}</h3>
                  <span className="metric-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
                </div>
                <p className="metric-value">{metric.value}</p>
                <p className="metric-note">{metric.note}</p>
                {metric.href ? <Link className="metric-link" href={metric.href}>View details <span aria-hidden="true">→</span></Link> : null}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="realtime-title" className="panel realtime-panel">
        <div className="panel-heading">
          <div><h2 id="realtime-title"><span className="live-dot" aria-hidden="true" /> Live operations</h2><p>Current marketplace activity at a glance</p></div>
        </div>
        <div className="realtime-grid">
          <article className="realtime-card">
            <span>Paid orders</span>
            <strong>{!canReadOrders || paidOrdersError || paidOrderCount === null ? "—" : paidOrderCount.toLocaleString()}</strong>
            <p>Payment verified</p>
          </article>
          <article className="realtime-card">
            <span>Awaiting fulfillment</span>
            <strong>{!canReadOrders || fulfillmentAttentionError || fulfillmentAttentionCount === null ? "—" : fulfillmentAttentionCount.toLocaleString()}</strong>
            <p>Paid orders needing attention</p>
          </article>
          <article className="realtime-card">
            <span>Vendor applications</span>
            <strong>{!canReadVendors || vendorAppError || vendorAppCount === null ? "—" : vendorAppCount.toLocaleString()}</strong>
            <p>Awaiting review</p>
          </article>
          <article className="realtime-card">
            <span>Stock conflicts</span>
            <strong>{!canReadOrders || stockConflictError || stockConflictCount === null ? "—" : stockConflictCount.toLocaleString()}</strong>
            <p>Orders with inventory issues</p>
          </article>
        </div>
      </section>

      <div className="revenue-performance-grid marketplace-revenue-grid">
        <section aria-labelledby="revenue-chart-title" className="panel revenue-panel">
          <div className="panel-heading">
            <div><h2 id="revenue-chart-title">Revenue performance</h2><p>Latest payment-verified order totals before return refunds, in NGN</p></div>
            {canReadOrders ? <Link className="overview-link" href="/dashboard/orders">View orders <span aria-hidden="true">→</span></Link> : null}
          </div>
          {recentOrdersResult.error ? (
            <p className="collection-message" role="alert">Revenue performance could not be loaded.</p>
          ) : chartPoints.length ? (
            <div className="revenue-chart-wrap">
              <svg className="revenue-chart" viewBox="0 0 1000 250" role="img" aria-labelledby="revenue-chart-title revenue-chart-description">
                <desc id="revenue-chart-description">Totals for the latest paid orders in Nigerian naira, plotted in chronological order.</desc>
                {[40, 95, 150, 205].map((y) => <line className="chart-gridline" key={y} x1="32" x2="968" y1={y} y2={y} />)}
                <path className="chart-area" d={chartArea} />
                {chartPoints.length > 1 ? <path className="chart-line" d={chartLine} /> : null}
                {chartPoints.map(({ order, x, y }) => (
                  <circle className="chart-point" key={order.id} cx={x} cy={y} r="6">
                    <title>{`${formatDate(order.created_at)}: ${formatAmount(Number(order.total_kobo))}`}</title>
                  </circle>
                ))}
              </svg>
              <div className="chart-dates" aria-hidden="true">
                {chartPoints.map(({ order }) => <span key={order.id}>{formatDate(order.created_at)}</span>)}
              </div>
            </div>
          ) : (
            <p className="collection-message">No recent paid NGN orders are available to chart.</p>
          )}
        </section>

      </div>

      <section aria-labelledby="activity-title" className="overview-activity">
        <div className="overview-section-heading">
          <div><h2 id="activity-title">Recent marketplace activity</h2><p>Latest orders and vendor applications from the live workspace</p></div>
        </div>
        <div className="dashboard-panels">
          {canReadOrders ? (
            <section aria-labelledby="recent-orders-title" className="panel activity-panel">
              <div className="panel-heading">
                <div><h2 id="recent-orders-title">Recent orders</h2><p>Latest parent orders and current operational state</p></div>
                <Link className="overview-link" href="/dashboard/orders">All orders <span aria-hidden="true">→</span></Link>
              </div>
              {recentOrdersResult.error ? (
                <p className="collection-message" role="alert">Recent orders could not be loaded.</p>
              ) : recentOrders.length ? (
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>Order</th><th>Date</th><th>Amount</th><th>Payment</th><th>Order status</th></tr></thead>
                    <tbody>
                      {recentOrders.map((order) => (
                        <tr className={order.stock_conflict || (order.payment_status === "paid" && ["pending", "paid"].includes(order.status)) ? "order-fulfillment-attention" : undefined} key={order.id}>
                          <td><Link href={`/dashboard/orders/${order.id}`}><code>{order.id.slice(0, 8)}</code></Link></td>
                          <td>{formatDate(order.created_at)}</td>
                          <td>{formatAmount(Number(order.total_kobo), order.currency)}</td>
                          <td>{order.payment_status}</td>
                          <td>{order.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="collection-message">No orders found.</p>}
            </section>
          ) : null}

          {canReadVendors ? (
            <section aria-labelledby="recent-vendors-title" className="panel activity-panel">
              <div className="panel-heading">
                <div><h2 id="recent-vendors-title">Recent vendor applications</h2><p>Applications pending review</p></div>
                <Link className="overview-link" href="/dashboard/vendors?status=pending">Review vendors <span aria-hidden="true">→</span></Link>
              </div>
              {recentVendorAppsResult.error ? (
                <p className="collection-message" role="alert">Vendor applications could not be loaded.</p>
              ) : recentVendorApps.length ? (
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>Vendor</th><th>Seller type</th><th>Applied</th></tr></thead>
                    <tbody>
                      {recentVendorApps.map((vendor) => (
                        <tr key={vendor.user_id}>
                          <td><Link href={`/dashboard/vendors/${vendor.user_id}`}>{vendorName(vendor)}</Link></td>
                          <td>{vendor.seller_type}</td>
                          <td>{formatDate(vendor.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="collection-message">No vendor applications are awaiting review.</p>}
            </section>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="pending-approvals-title" className="panel pending-approvals-panel" id="pending-approvals">
        <div className="panel-heading">
          <div><h2 id="pending-approvals-title">Pending Approvals</h2><p>Vendor applications and products awaiting review</p></div>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Request</th><th>Type</th><th>Submitted</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {canReadVendors && recentVendorAppsResult.error ? (
                <tr><td colSpan={5} role="alert">Vendor applications could not be loaded.</td></tr>
              ) : null}
              {canReadProducts && pendingProductsResult.error ? (
                <tr><td colSpan={5} role="alert">Pending products could not be loaded.</td></tr>
              ) : null}
              {pendingApprovals.map((approval) => (
                <tr key={`${approval.type}-${approval.id}`}>
                  <td>{approval.name}</td>
                  <td>{approval.type}</td>
                  <td>{formatDate(approval.createdAt)}</td>
                  <td><span className={`user-status ${approval.type === "Vendor" ? "vendor-status-pending" : "product-status-pending"}`}>Pending</span></td>
                  <td><Link className="overview-link" href={approval.href}>Review</Link></td>
                </tr>
              ))}
              {pendingApprovals.length === 0 && !recentVendorAppsResult.error && !pendingProductsResult.error ? (
                <tr><td className="collection-message" colSpan={5}>No pending approvals are available for your role.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="operational-alerts-title" className="panel setup-panel">
        <div className="panel-heading">
          <div><h2 id="operational-alerts-title">Operational alerts</h2><p>Items requiring staff follow-up</p></div>
        </div>
        <ul className="workspace-list">
          {canReadOrders ? (
            <>
              <li>
                <span>Paid orders awaiting fulfillment</span>
                <strong className={fulfillmentAttentionCount ? "status-unavailable" : "status-available"}>
                  {fulfillmentAttentionError || fulfillmentAttentionCount === null ? "Unavailable" : fulfillmentAttentionCount.toLocaleString()}
                </strong>
                {fulfillmentAttentionError ? null : <Link className="overview-link" href="/dashboard/orders?payment=paid">Review</Link>}
              </li>
              <li>
                <span>Orders with stock conflicts</span>
                <strong className={stockConflictCount ? "status-unavailable" : "status-available"}>
                  {stockConflictError || stockConflictCount === null ? "Unavailable" : stockConflictCount.toLocaleString()}
                </strong>
                {stockConflictError ? null : <Link className="overview-link" href="/dashboard/orders">Review</Link>}
              </li>
            </>
          ) : null}
          {canReadVendors && vendorAppCount ? (
            <li><span>Vendor applications awaiting review</span><strong className="status-unavailable">{vendorAppCount.toLocaleString()}</strong><Link className="overview-link" href="/dashboard/vendors?status=pending">Review</Link></li>
          ) : null}
          {canReadProducts && productCount ? (
            <li><span>Products awaiting approval</span><strong className="status-unavailable">{productCount.toLocaleString()}</strong><Link className="overview-link" href="/dashboard/products?status=pending">Review</Link></li>
          ) : null}
        </ul>
        <div className="workspace-links">
          {canReadFinance ? <Link className="overview-link" href="/dashboard/finance">Finance overview <span aria-hidden="true">→</span></Link> : null}
          {canReadVendorEarnings ? <Link className="overview-link" href="/dashboard/vendor-earnings">Vendor earnings <span aria-hidden="true">→</span></Link> : null}
          {canReadOrders ? <Link className="overview-link" href="/dashboard/fulfillment">Fulfillment queue <span aria-hidden="true">→</span></Link> : null}
          {canReadShipments ? <Link className="overview-link" href="/dashboard/shipments">Shipments <span aria-hidden="true">→</span></Link> : null}
          {canReadVendors ? <Link className="overview-link" href="/dashboard/vendors">Vendor approvals <span aria-hidden="true">→</span></Link> : null}
          {canReadProducts ? <Link className="overview-link" href="/dashboard/products">Product approvals <span aria-hidden="true">→</span></Link> : null}
        </div>
      </section>
    </div>
  );
}
