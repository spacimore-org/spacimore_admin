import Link from "next/link";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getPaidFinancialTotals } from "@/lib/admin-finance";
import { createClient } from "@/lib/supabase/server";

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

export default async function DashboardPage() {
  await requireAdmin();
  const [
    canReadOrders,
    canReadFinance,
    canReadVendorEarnings,
    canReadVendors,
    canReadProducts,
    canReadShipments,
  ] = await Promise.all([
    hasPermission("orders.read"),
    hasPermission("finance.read"),
    hasPermission("vendor_earnings.read"),
    hasPermission("vendors.read"),
    hasPermission("products.read"),
    hasPermission("shipments.read"),
  ]);
  const supabase = await createClient();

  const [
    financeResult,
    ordersResult,
    paidOrdersResult,
    pendingOrdersResult,
    fulfillmentAttentionResult,
    stockConflictResult,
    vendorAppsResult,
    productsResult,
    recentOrdersResult,
    recentVendorAppsResult,
  ] = await Promise.all([
    canReadFinance || canReadVendorEarnings
      ? canReadOrders
        ? getPaidFinancialTotals(supabase)
        : getPaidFinancialTotals(supabase, true)
      : Promise.resolve({ totals: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "paid")
      : Promise.resolve({ count: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending")
      : Promise.resolve({ count: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true })
        .eq("payment_status", "paid").or("status.in.(pending,paid),stock_conflict.eq.true")
      : Promise.resolve({ count: null, error: null }),
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true }).eq("stock_conflict", true)
      : Promise.resolve({ count: null, error: null }),
    canReadVendors
      ? supabase.from("vendor_profiles").select("user_id", { count: "exact", head: true }).eq("verification_status", "pending")
      : Promise.resolve({ count: null, error: null }),
    canReadProducts
      ? supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "pending")
      : Promise.resolve({ count: null, error: null }),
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
        .order("created_at", { ascending: false })
        .limit(6)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const countResults = [
    ["orders", ordersResult],
    ["paid orders", paidOrdersResult],
    ["pending orders", pendingOrdersResult],
    ["fulfillment attention", fulfillmentAttentionResult],
    ["stock conflicts", stockConflictResult],
    ["vendor applications", vendorAppsResult],
    ["pending products", productsResult],
  ] as const;
  for (const [label, result] of countResults) {
    if (result.error) console.error(`Unable to load ${label} count.`, result.error);
  }
  if (financeResult.error) console.error("Unable to load dashboard financial totals.", financeResult.error);
  if (recentOrdersResult.error) console.error("Unable to load recent orders.", recentOrdersResult.error);
  if (recentVendorAppsResult.error) console.error("Unable to load recent vendor applications.", recentVendorAppsResult.error);

  const { count: orderCount, error: ordersError } = ordersResult;
  const { count: paidOrderCount, error: paidOrdersError } = paidOrdersResult;
  const { count: pendingOrderCount, error: pendingOrdersError } = pendingOrdersResult;
  const { count: fulfillmentAttentionCount, error: fulfillmentAttentionError } = fulfillmentAttentionResult;
  const { count: stockConflictCount, error: stockConflictError } = stockConflictResult;
  const { count: vendorAppCount, error: vendorAppError } = vendorAppsResult;
  const { count: productCount, error: productError } = productsResult;
  const financialTotals = financeResult.totals;
  const recentOrders = recentOrdersResult.data ?? [];
  const recentVendorApps = recentVendorAppsResult.data ?? [];

  const metrics = [
    {
      label: "Total GMV",
      value: !canReadFinance || financeResult.error || !financialTotals ? "—" : formatAmount(financialTotals.gmvKobo),
      note: "Paid orders only",
      href: canReadFinance ? "/dashboard/finance" : undefined,
    },
    {
      label: "Platform commission",
      value: !canReadFinance || financeResult.error || !financialTotals ? "—" : formatAmount(financialTotals.commissionKobo),
      note: "Stored paid-order snapshots",
      href: canReadFinance ? "/dashboard/finance" : undefined,
    },
    {
      label: "Total orders",
      value: !canReadOrders || ordersError || orderCount === null ? "—" : orderCount.toLocaleString(),
      note: "All marketplace orders",
      href: canReadOrders ? "/dashboard/orders" : undefined,
    },
    {
      label: "Paid orders",
      value: !canReadOrders || paidOrdersError || paidOrderCount === null ? "—" : paidOrderCount.toLocaleString(),
      note: "Payment verified",
      href: canReadOrders ? "/dashboard/orders?payment=paid" : undefined,
    },
    {
      label: "Pending orders",
      value: !canReadOrders || pendingOrdersError || pendingOrderCount === null ? "—" : pendingOrderCount.toLocaleString(),
      note: "Order status pending",
      href: canReadOrders ? "/dashboard/orders?status=pending" : undefined,
    },
    {
      label: "Fulfillment attention",
      value: !canReadOrders || fulfillmentAttentionError || fulfillmentAttentionCount === null ? "—" : fulfillmentAttentionCount.toLocaleString(),
      note: "Paid orders awaiting fulfillment or with stock conflicts",
      href: canReadOrders ? "/dashboard/orders?payment=paid" : undefined,
    },
    {
      label: "Vendor applications",
      value: !canReadVendors || vendorAppError || vendorAppCount === null ? "—" : vendorAppCount.toLocaleString(),
      note: "Awaiting review",
      href: canReadVendors ? "/dashboard/vendors?status=pending" : undefined,
    },
    {
      label: "Products awaiting approval",
      value: !canReadProducts || productError || productCount === null ? "—" : productCount.toLocaleString(),
      note: "Pending product review",
      href: canReadProducts ? "/dashboard/products?status=pending" : undefined,
    },
    {
      label: "Vendor earnings",
      value: !canReadVendorEarnings || financeResult.error || !financialTotals ? "—" : formatAmount(financialTotals.vendorEarningsKobo),
      note: "Gross earnings, not settled",
      href: canReadVendorEarnings ? "/dashboard/vendor-earnings" : undefined,
    },
  ];

  return (
    <div className="page-content dashboard-overview">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Marketplace / Overview</p>
          <h1>Dashboard overview</h1>
          <p className="page-description">Live marketplace and operations metrics from Supabase.</p>
        </div>
        <span className="date-chip">Admin workspace</span>
      </div>

      <section aria-labelledby="overview-metrics-title" className="overview-section">
        <div className="overview-section-heading">
          <div><h2 id="overview-metrics-title">Executive summary</h2><p>Financial and operational metrics</p></div>
        </div>
        <div className="metric-grid">
          {metrics.map((metric) => (
            <article className="metric-card" key={metric.label}>
              <h3>{metric.label}</h3>
              <p className="metric-value">{metric.value}</p>
              <p className="metric-note">{metric.note}</p>
              {metric.href ? <Link className="metric-link" href={metric.href}>View details <span aria-hidden="true">→</span></Link> : null}
            </article>
          ))}
        </div>
      </section>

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
