import Link from "next/link";
import { Activity, BadgeCheck, Gift, Package, Settings, UsersRound, Wallet } from "lucide-react";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { loadPlatformStore } from "@/lib/platform-store";
import { createClient } from "@/lib/supabase/server";

type ModuleState = "connected" | "restricted" | "unavailable" | "not-connected";

export default async function SystemOverviewPage() {
  await requireAdmin();
  const [canReadOrders, canReadVendors] = await Promise.all([
    hasPermission("orders.read"),
    hasPermission("vendors.read"),
  ]);
  const supabase = await createClient();
  const platformStoreResult: Awaited<ReturnType<typeof loadPlatformStore>> = canReadVendors
    ? await loadPlatformStore(supabase)
    : { store: null, error: null, migrationPending: false };
  const { store, error: storeError } = platformStoreResult;
  const [ordersResult, vendorsResult] = await Promise.all([
    canReadOrders
      ? supabase.from("orders").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: null, error: null }),
    canReadVendors
      ? storeError
        ? Promise.resolve({ count: null, error: storeError })
        : (() => {
          let query = supabase.from("vendor_profiles").select("user_id", { count: "exact", head: true });
          if (store) query = query.neq("user_id", store.user_id);
          return query;
        })()
      : Promise.resolve({ count: null, error: null }),
  ]);

  if (ordersResult.error) console.error("Unable to load Marketplace order count for system overview.", ordersResult.error);
  if (vendorsResult.error) console.error("Unable to load vendor count for system overview.", vendorsResult.error);

  const modules: Array<{
    label: string;
    value: string;
    detail: string;
    state: ModuleState;
    icon: typeof Package;
    href?: string;
  }> = [
    {
      label: "Ecommerce",
      value: "—",
      detail: "Standalone UI workspace",
      state: "not-connected",
      icon: Package,
      href: "/dashboard/ecommerce-management",
    },
    {
      label: "Artisans",
      value: "—",
      detail: "Standalone UI workspace",
      state: "not-connected",
      icon: BadgeCheck,
      href: "/dashboard/artisan-management",
    },
    { label: "Storage Space", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: Package, href: "/dashboard/storage-space-management" },
    { label: "Agents", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: UsersRound, href: "/dashboard/agent-management" },
    { label: "Spacekoins", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: Wallet, href: "/dashboard/spacekoin-management" },
    { label: "Reward Systems", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: Gift, href: "/dashboard/rewards-management" },
    { label: "Communications & Apps", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: Activity, href: "/dashboard/communications-apps" },
    { label: "Business & System Management", value: "—", detail: "Standalone UI workspace", state: "not-connected", icon: Settings, href: "/dashboard/business-system-management" },
  ];
  const connectedCount = modules.filter(({ state }) => state === "connected").length;
  const marketplaceOrderCount = !canReadOrders || ordersResult.error || ordersResult.count === null
    ? "—"
    : ordersResult.count.toLocaleString();
  const vendorCount = !canReadVendors || vendorsResult.error || vendorsResult.count === null
    ? "—"
    : vendorsResult.count.toLocaleString();

  const summaryMetrics = [
    { label: "Services connected", value: `${connectedCount} of ${modules.length}`, note: "Live data integrations", icon: Activity },
    { label: "Marketplace orders", value: marketplaceOrderCount, note: "Across the commerce service", icon: Package, href: "/dashboard/marketplace" },
    { label: "Vendor profiles", value: vendorCount, note: "Across the marketplace", icon: BadgeCheck, href: "/dashboard/vendors" },
  ];

  return (
    <div className="page-content dashboard-overview">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SpaciMore Centre</p>
          <h1>SpaciMore Overview</h1>
          <p className="page-description">System-wide health and service connections across SpaciMore.</p>
        </div>
        <Link className="overview-link" href="/dashboard/marketplace">Open Marketplace <span aria-hidden="true">→</span></Link>
      </div>

      <section aria-labelledby="system-health-title" className="overview-section">
        <div className="overview-section-heading">
          <div><h2 id="system-health-title">System health</h2><p>Summary across the services connected to this admin</p></div>
        </div>
        <div className="metric-grid">
          {summaryMetrics.map(({ href, icon: Icon, label, note, value }) => (
            <article className="metric-card metric-card-0" key={label}>
              <div className="metric-card-top">
                <h3>{label}</h3>
                <span className="metric-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
              </div>
              <p className="metric-value">{value}</p>
              <p className="metric-note">{note}</p>
              {href ? <Link className="metric-link" href={href}>View details <span aria-hidden="true">→</span></Link> : null}
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="system-modules-title" className="panel business-module-panel">
        <div className="business-module-heading">
          <div>
            <h2 id="system-modules-title">SpaciMore services</h2>
            <p>Connection status for the platform&apos;s business modules</p>
          </div>
          <span className="module-performance-badge">{connectedCount} of {modules.length} connected</span>
        </div>
        <div className="business-module-grid">
          {modules.map(({ detail, href, icon: Icon, label, state, value }, index) => {
            const content = (
              <>
                <div className="business-module-card-top">
                  <h3>{label}</h3>
                  <span className={`business-module-icon business-module-icon-${index}`} aria-hidden="true">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                </div>
                <strong className="business-module-value">{value}</strong>
                <p>{state === "connected" ? detail : state === "restricted" ? "Access restricted" : "No connected data source"}</p>
                <div
                  aria-label={`${label} data connection`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={state === "connected" ? 100 : 0}
                  aria-valuetext={state}
                  className="module-progress"
                  role="progressbar"
                >
                  <span className={state === "connected" ? "connected" : ""} />
                </div>
                <small>{state === "connected" ? "Live data connected" : state === "restricted" ? "Restricted" : state === "unavailable" ? "Data unavailable" : "Not connected"}</small>
              </>
            );
            return href ? (
              <Link className="business-module-card" href={href} key={label}>{content}</Link>
            ) : (
              <article className="business-module-card" key={label}>{content}</article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="platform-admin-title" className="panel setup-panel">
        <div className="panel-heading">
          <div><h2 id="platform-admin-title">Platform administration</h2><p>Global finance and oversight tools</p></div>
        </div>
        <div className="workspace-links">
          <Link className="overview-link" href="/dashboard/finance">Revenue &amp; Finance <span aria-hidden="true">→</span></Link>
          <Link className="overview-link" href="/dashboard/audit">Reports &amp; Audit Log <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
  );
}
