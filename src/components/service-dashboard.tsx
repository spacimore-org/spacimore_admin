import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BellRing,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Coins,
  Gift,
  Hammer,
  Megaphone,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings2,
  ShoppingBag,
  Star,
  Store,
  Trophy,
  UsersRound,
  Utensils,
  WalletCards,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export type ServiceDashboardConfig = {
  slug: string;
  name: string;
  category: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  metrics: Array<{ label: string; value: string; note: string; icon: LucideIcon }>;
  operations: Array<{ label: string; value: string; detail: string; tone?: "positive" | "warning" }>;
  queueTitle: string;
  queueDescription: string;
  columns: string[];
  emptyTitle: string;
  emptyDescription: string;
};

export const serviceDashboards: Record<string, ServiceDashboardConfig> = {
  accommodation: {
    slug: "accommodation",
    name: "Accommodation",
    category: "Hospitality & Experiences",
    description: "Manage stays, hosts, reservations, availability and guest support.",
    icon: Building2,
    accent: "violet",
    metrics: [
      { label: "Active listings", value: "0", note: "No connected properties", icon: Building2 },
      { label: "Reservations", value: "0", note: "No reservations today", icon: CalendarDays },
      { label: "Occupancy rate", value: "—", note: "Requires reservation data", icon: BarChart3 },
      { label: "Host applications", value: "0", note: "No applications waiting", icon: UsersRound },
    ],
    operations: [
      { label: "Check-ins today", value: "0", detail: "No scheduled arrivals" },
      { label: "Check-outs today", value: "0", detail: "No scheduled departures" },
      { label: "Support cases", value: "0", detail: "No open guest cases", tone: "positive" },
    ],
    queueTitle: "Reservation and host queue",
    queueDescription: "Review new hosts, reservations and property updates in one place.",
    columns: ["Record", "Type", "Date", "Status", "Action"],
    emptyTitle: "Accommodation data is not connected yet",
    emptyDescription: "Connect property and reservation data to start managing stays from this workspace.",
  },
  food: {
    slug: "food",
    name: "Food",
    category: "Hospitality & Experiences",
    description: "Run food ordering, restaurant partners, dispatch and delivery operations.",
    icon: Utensils,
    accent: "orange",
    metrics: [
      { label: "Orders today", value: "0", note: "No food orders yet", icon: ShoppingBag },
      { label: "Active deliveries", value: "0", note: "No riders currently dispatched", icon: Activity },
      { label: "Restaurants", value: "0", note: "No connected partners", icon: Store },
      { label: "Gross sales", value: "—", note: "Requires order data", icon: WalletCards },
    ],
    operations: [
      { label: "New orders", value: "0", detail: "Orders waiting for acceptance" },
      { label: "Preparing", value: "0", detail: "Meals in restaurant kitchens" },
      { label: "Out for delivery", value: "0", detail: "Riders on active routes", tone: "positive" },
      { label: "Needs attention", value: "0", detail: "Late or failed deliveries", tone: "warning" },
    ],
    queueTitle: "Food operations board",
    queueDescription: "A Chowdeck-style command centre for orders, kitchens and delivery partners.",
    columns: ["Order", "Restaurant", "Customer", "Status", "Placed"],
    emptyTitle: "Food operations are not connected yet",
    emptyDescription: "Connect restaurant, order and rider data to start dispatching food deliveries from this board.",
  },
  events: {
    slug: "events",
    name: "Events",
    category: "Hospitality & Experiences",
    description: "Manage event listings, organizers, tickets, attendance and schedules.",
    icon: CalendarDays,
    accent: "blue",
    metrics: [
      { label: "Live events", value: "0", note: "No published events", icon: CalendarDays },
      { label: "Tickets sold", value: "0", note: "No ticket activity", icon: CheckCircle2 },
      { label: "Organizers", value: "0", note: "No connected organizers", icon: UsersRound },
      { label: "Ticket revenue", value: "—", note: "Requires ticket data", icon: WalletCards },
    ],
    operations: [
      { label: "Starting soon", value: "0", detail: "Events beginning within 24 hours" },
      { label: "Pending approval", value: "0", detail: "Organizer submissions" },
      { label: "Attendance issues", value: "0", detail: "Check-in exceptions", tone: "warning" },
    ],
    queueTitle: "Event management queue",
    queueDescription: "Review event submissions, ticket activity and attendance operations.",
    columns: ["Event", "Organizer", "Date", "Tickets", "Status"],
    emptyTitle: "Event data is not connected yet",
    emptyDescription: "Connect event and ticketing data to start managing experiences from this workspace.",
  },
  "free-giveaways": {
    slug: "free-giveaways",
    name: "Free Giveaways",
    category: "Community",
    description: "Moderate giveaway campaigns, claims, fulfillment and community impact.",
    icon: Gift,
    accent: "pink",
    metrics: [
      { label: "Active campaigns", value: "0", note: "No live campaigns", icon: Gift },
      { label: "Claims today", value: "0", note: "No claims received", icon: CheckCircle2 },
      { label: "Items available", value: "0", note: "No inventory connected", icon: Package },
      { label: "Awaiting pickup", value: "0", note: "No outstanding pickups", icon: Clock3 },
    ],
    operations: [
      { label: "New submissions", value: "0", detail: "Giveaways waiting for review" },
      { label: "Fraud checks", value: "0", detail: "No claims flagged", tone: "positive" },
      { label: "Fulfillment issues", value: "0", detail: "No unresolved handovers", tone: "warning" },
    ],
    queueTitle: "Giveaway moderation queue",
    queueDescription: "Review campaigns and keep claims, pickups and fulfillment organized.",
    columns: ["Campaign", "Owner", "Claims", "Pickup date", "Status"],
    emptyTitle: "Giveaway data is not connected yet",
    emptyDescription: "Connect giveaway campaigns and claims to start moderating community distributions.",
  },
  "community-networking": {
    slug: "community-networking",
    name: "Community Networking",
    category: "Community",
    description: "Grow member communities, connections, groups and engagement.",
    icon: UsersRound,
    accent: "green",
    metrics: [
      { label: "Members", value: "0", note: "No member data connected", icon: UsersRound },
      { label: "New connections", value: "0", note: "No connection activity", icon: ArrowUpRight },
      { label: "Active groups", value: "0", note: "No groups configured", icon: MessageSquare },
      { label: "Reports to review", value: "0", note: "No community reports", icon: BellRing },
    ],
    operations: [
      { label: "New members", value: "0", detail: "Joined in the last 24 hours" },
      { label: "Open introductions", value: "0", detail: "Connections awaiting response" },
      { label: "Moderation queue", value: "0", detail: "No reports requiring action", tone: "positive" },
    ],
    queueTitle: "Community activity",
    queueDescription: "Monitor members, groups and moderation signals without losing the human context.",
    columns: ["Member or group", "Activity", "Created", "Owner", "Status"],
    emptyTitle: "Community data is not connected yet",
    emptyDescription: "Connect member and networking data to start supporting the SpaciMore community.",
  },
  "rewards-management": {
    slug: "rewards-management",
    name: "Rewards Management",
    category: "Community",
    description: "Create reward programs, track points, redemptions and member benefits.",
    icon: Trophy,
    accent: "gold",
    metrics: [
      { label: "Active programs", value: "0", note: "No programs configured", icon: Trophy },
      { label: "Points issued", value: "0", note: "No points activity", icon: Coins },
      { label: "Redemptions", value: "0", note: "No rewards redeemed", icon: Gift },
      { label: "Members enrolled", value: "0", note: "No member data connected", icon: UsersRound },
    ],
    operations: [
      { label: "Pending redemptions", value: "0", detail: "No rewards awaiting fulfillment" },
      { label: "Expiring points", value: "0", detail: "No points expiring soon" },
      { label: "Program alerts", value: "0", detail: "No reward system alerts", tone: "positive" },
    ],
    queueTitle: "Rewards activity queue",
    queueDescription: "Manage programs and keep points, benefits and redemptions transparent.",
    columns: ["Member", "Program", "Points", "Last activity", "Status"],
    emptyTitle: "Rewards data is not connected yet",
    emptyDescription: "Connect loyalty programs and member activity to start managing rewards.",
  },
  "banner-ad": {
    slug: "banner-ad",
    name: "Banner Ad",
    category: "Marketing & Growth",
    description: "Place and monitor promotional banners across the SpaciMore platform.",
    icon: Megaphone,
    accent: "purple",
    metrics: [
      { label: "Live banners", value: "0", note: "No campaigns running", icon: Megaphone },
      { label: "Impressions", value: "0", note: "No impression data", icon: BarChart3 },
      { label: "Clicks", value: "0", note: "No click data", icon: ArrowUpRight },
      { label: "Click-through rate", value: "—", note: "Requires campaign data", icon: Activity },
    ],
    operations: [
      { label: "Pending creatives", value: "0", detail: "No banners awaiting review" },
      { label: "Ending soon", value: "0", detail: "No campaigns ending soon" },
      { label: "Delivery issues", value: "0", detail: "No placement alerts", tone: "positive" },
    ],
    queueTitle: "Banner campaign queue",
    queueDescription: "Review creatives, placements and campaign performance at a glance.",
    columns: ["Campaign", "Placement", "Schedule", "Impressions", "Status"],
    emptyTitle: "Banner ad data is not connected yet",
    emptyDescription: "Connect campaign and placement data to start managing platform banners.",
  },
  "ads-management": {
    slug: "ads-management",
    name: "Ads Management",
    category: "Marketing & Growth",
    description: "Manage advertiser accounts, campaigns, budgets and performance.",
    icon: BarChart3,
    accent: "purple",
    metrics: [
      { label: "Active campaigns", value: "0", note: "No campaigns running", icon: BarChart3 },
      { label: "Advertisers", value: "0", note: "No advertiser data", icon: UsersRound },
      { label: "Spend this month", value: "—", note: "Requires billing data", icon: WalletCards },
      { label: "Conversions", value: "0", note: "No conversion data", icon: CheckCircle2 },
    ],
    operations: [
      { label: "Campaigns for review", value: "0", detail: "No campaigns awaiting approval" },
      { label: "Budget alerts", value: "0", detail: "No accounts near budget limits", tone: "warning" },
      { label: "Billing issues", value: "0", detail: "No advertiser billing issues", tone: "positive" },
    ],
    queueTitle: "Advertising operations",
    queueDescription: "Keep campaigns, advertiser approvals and delivery performance in one workspace.",
    columns: ["Campaign", "Advertiser", "Budget", "Performance", "Status"],
    emptyTitle: "Advertising data is not connected yet",
    emptyDescription: "Connect advertiser and campaign data to start managing paid growth.",
  },
  "agent-management": {
    slug: "agent-management",
    name: "Agent Management",
    category: "Marketing & Growth",
    description: "Manage field agents, territories, referrals and performance.",
    icon: UsersRound,
    accent: "blue",
    metrics: [
      { label: "Active agents", value: "0", note: "No agent data connected", icon: UsersRound },
      { label: "Leads this month", value: "0", note: "No leads recorded", icon: ArrowUpRight },
      { label: "Conversions", value: "0", note: "No conversion data", icon: CheckCircle2 },
      { label: "Pending approvals", value: "0", note: "No agent applications", icon: Clock3 },
    ],
    operations: [
      { label: "Agents online", value: "0", detail: "No availability data" },
      { label: "Unassigned leads", value: "0", detail: "No lead queue", tone: "warning" },
      { label: "Payout reviews", value: "0", detail: "No commissions awaiting review", tone: "positive" },
    ],
    queueTitle: "Agent activity queue",
    queueDescription: "Review agents, referrals and territory activity with clear ownership.",
    columns: ["Agent", "Territory", "Leads", "Conversion", "Status"],
    emptyTitle: "Agent data is not connected yet",
    emptyDescription: "Connect agent and referral data to start managing field growth.",
  },
  "ecommerce-management": {
    slug: "ecommerce-management",
    name: "Ecommerce Management",
    category: "Commerce",
    description: "Manage commerce channels, catalog operations and online sales performance.",
    icon: ShoppingBag,
    accent: "orange",
    metrics: [
      { label: "Channels", value: "0", note: "No channels connected", icon: Store },
      { label: "Products", value: "0", note: "No catalog data", icon: Package },
      { label: "Orders today", value: "0", note: "No order activity", icon: ShoppingBag },
      { label: "Gross sales", value: "—", note: "Requires commerce data", icon: WalletCards },
    ],
    operations: [
      { label: "Catalog alerts", value: "0", detail: "No product issues" },
      { label: "Orders to fulfill", value: "0", detail: "No fulfillment queue" },
      { label: "Channel issues", value: "0", detail: "No channel connection alerts", tone: "positive" },
    ],
    queueTitle: "Commerce operations",
    queueDescription: "Coordinate catalog, channels and orders across the wider commerce service.",
    columns: ["Record", "Channel", "Updated", "Owner", "Status"],
    emptyTitle: "Ecommerce data is not connected yet",
    emptyDescription: "The existing Marketplace remains available separately. Connect additional commerce channels here when ready.",
  },
  "artisan-management": {
    slug: "artisan-management",
    name: "Artisan Management",
    category: "Commerce",
    description: "Support artisan onboarding, profiles, products and vendor quality.",
    icon: Hammer,
    accent: "gold",
    metrics: [
      { label: "Artisans", value: "0", note: "No artisan data connected", icon: Hammer },
      { label: "Pending applications", value: "0", note: "No applications to review", icon: Clock3 },
      { label: "Published profiles", value: "0", note: "No profiles published", icon: Star },
      { label: "Quality reviews", value: "0", note: "No reviews pending", icon: CheckCircle2 },
    ],
    operations: [
      { label: "Profile reviews", value: "0", detail: "No profiles awaiting review" },
      { label: "Product checks", value: "0", detail: "No artisan products to inspect" },
      { label: "Support cases", value: "0", detail: "No open artisan cases", tone: "positive" },
    ],
    queueTitle: "Artisan management queue",
    queueDescription: "Review artisan applications, profiles and product quality in one place.",
    columns: ["Artisan", "Craft", "Products", "Joined", "Status"],
    emptyTitle: "Artisan data is not connected yet",
    emptyDescription: "The existing Marketplace vendor area remains available separately. Connect artisan-specific data here when ready.",
  },
  "storage-space-management": {
    slug: "storage-space-management",
    name: "Storage Space Management",
    category: "Hospitality & Experiences",
    description: "Manage storage listings, reservations, access and space owners.",
    icon: Warehouse,
    accent: "green",
    metrics: [
      { label: "Available spaces", value: "0", note: "No storage listings", icon: Warehouse },
      { label: "Active bookings", value: "0", note: "No bookings today", icon: CalendarDays },
      { label: "Space owners", value: "0", note: "No owner data connected", icon: UsersRound },
      { label: "Utilization", value: "—", note: "Requires booking data", icon: BarChart3 },
    ],
    operations: [
      { label: "Access requests", value: "0", detail: "No access requests waiting" },
      { label: "Expiring bookings", value: "0", detail: "No bookings ending soon" },
      { label: "Space issues", value: "0", detail: "No reported space issues", tone: "positive" },
    ],
    queueTitle: "Storage space queue",
    queueDescription: "Coordinate listings, bookings and access for storage customers and owners.",
    columns: ["Space", "Owner", "Capacity", "Booking", "Status"],
    emptyTitle: "Storage data is not connected yet",
    emptyDescription: "Connect storage listings and booking data to start managing spaces.",
  },
  "spacekoin-management": {
    slug: "spacekoin-management",
    name: "SpaceKoin Management",
    category: "Platform",
    description: "Monitor SpaceKoin balances, transactions, issuances and platform controls.",
    icon: Coins,
    accent: "gold",
    metrics: [
      { label: "Circulating balance", value: "—", note: "Requires wallet data", icon: Coins },
      { label: "Transactions today", value: "0", note: "No transaction activity", icon: Activity },
      { label: "Wallets", value: "0", note: "No wallet data connected", icon: WalletCards },
      { label: "Exceptions", value: "0", note: "No transaction exceptions", icon: BellRing },
    ],
    operations: [
      { label: "Transfers to review", value: "0", detail: "No transfers awaiting review" },
      { label: "Reconciliation", value: "0", detail: "No reconciliation issues", tone: "positive" },
      { label: "System alerts", value: "0", detail: "No wallet system alerts", tone: "positive" },
    ],
    queueTitle: "SpaceKoin operations",
    queueDescription: "Monitor wallet health and transaction controls with clear audit visibility.",
    columns: ["Transaction", "Wallet", "Amount", "Created", "Status"],
    emptyTitle: "SpaceKoin data is not connected yet",
    emptyDescription: "Connect wallet and ledger data to start managing SpaceKoin operations.",
  },
  "communication-apps": {
    slug: "communication-apps",
    name: "Communication & Apps",
    category: "Platform",
    description: "Manage notifications, messaging channels, app releases and communication health.",
    icon: MessageSquare,
    accent: "blue",
    metrics: [
      { label: "Messages today", value: "0", note: "No message activity", icon: MessageSquare },
      { label: "Active channels", value: "0", note: "No channels connected", icon: BellRing },
      { label: "App versions", value: "0", note: "No app release data", icon: Settings2 },
      { label: "Delivery rate", value: "—", note: "Requires message data", icon: BarChart3 },
    ],
    operations: [
      { label: "Failed deliveries", value: "0", detail: "No delivery failures", tone: "positive" },
      { label: "Broadcasts scheduled", value: "0", detail: "No scheduled broadcasts" },
      { label: "App incidents", value: "0", detail: "No incidents reported", tone: "positive" },
    ],
    queueTitle: "Communication operations",
    queueDescription: "Keep messages, notification channels and app releases visible to operators.",
    columns: ["Message or release", "Channel", "Audience", "Created", "Status"],
    emptyTitle: "Communication data is not connected yet",
    emptyDescription: "Connect messaging and app telemetry to start operating platform communications.",
  },
  "business-system-management": {
    slug: "business-system-management",
    name: "Business & System Management",
    category: "Platform",
    description: "Manage platform configuration, operational controls, integrations and system health.",
    icon: Settings2,
    accent: "slate",
    metrics: [
      { label: "System health", value: "—", note: "No monitoring data connected", icon: Activity },
      { label: "Integrations", value: "0", note: "No integrations registered", icon: Settings2 },
      { label: "Open incidents", value: "0", note: "No incidents reported", icon: BellRing },
      { label: "Audit events", value: "0", note: "No system events connected", icon: CheckCircle2 },
    ],
    operations: [
      { label: "Configuration changes", value: "0", detail: "No changes awaiting review" },
      { label: "Integration warnings", value: "0", detail: "No integration warnings", tone: "positive" },
      { label: "Open incidents", value: "0", detail: "No incidents requiring action", tone: "positive" },
    ],
    queueTitle: "Business and system queue",
    queueDescription: "Give administrators a calm, auditable view of platform operations and controls.",
    columns: ["Item", "Area", "Owner", "Updated", "Status"],
    emptyTitle: "System management data is not connected yet",
    emptyDescription: "Connect operational telemetry and configuration records to manage the platform here.",
  },
};

export function ServiceDashboard({ config }: { config: ServiceDashboardConfig }) {
  const Icon = config.icon;

  return (
    <div className={`page-content service-dashboard service-dashboard-${config.accent}`}>
      <div className="page-heading service-page-heading">
        <div>
          <p className="eyebrow">SpaciMore / {config.category}</p>
          <div className="service-title">
            <span className="service-title-icon" aria-hidden="true"><Icon size={24} strokeWidth={1.8} /></span>
            <h1>{config.name}</h1>
          </div>
          <p className="page-description">{config.description}</p>
        </div>
        <div className="service-heading-actions">
          <span className="service-status"><span aria-hidden="true" /> UI workspace</span>
          <button className="service-action-button" type="button"><Plus size={16} /> New record</button>
        </div>
      </div>

      <section aria-labelledby={`${config.slug}-overview-title`} className="overview-section">
        <div className="overview-section-heading">
          <div><h2 id={`${config.slug}-overview-title`}>{config.name} overview</h2><p>Operational metrics will appear here when this service is connected.</p></div>
          <Link className="overview-link" href="/dashboard">All services <ArrowUpRight size={15} /></Link>
        </div>
        <div className="metric-grid service-metric-grid">
          {config.metrics.map(({ icon: MetricIcon, label, note, value }, index) => (
            <article className={`metric-card metric-card-${index % 5}`} key={label}>
              <div className="metric-card-top">
                <h3>{label}</h3>
                <span className="metric-icon" aria-hidden="true"><MetricIcon size={20} strokeWidth={1.8} /></span>
              </div>
              <p className="metric-value">{value}</p>
              <p className="metric-note">{note}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby={`${config.slug}-operations-title`} className="panel service-operations-panel">
        <div className="panel-heading">
          <div><h2 id={`${config.slug}-operations-title`}><span className="live-dot service-live-dot" aria-hidden="true" /> Operations snapshot</h2><p>Designed for the daily rhythm of the {config.name.toLowerCase()} team.</p></div>
          <span className="service-demo-label">Awaiting data connection</span>
        </div>
        <div className="service-operations-grid">
          {config.operations.map(({ detail, label, tone, value }) => (
            <article className={`service-operation-card${tone ? ` ${tone}` : ""}`} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby={`${config.slug}-queue-title`} className="panel service-queue-panel">
        <div className="panel-heading">
          <div><h2 id={`${config.slug}-queue-title`}>{config.queueTitle}</h2><p>{config.queueDescription}</p></div>
          <button className="service-filter-button" type="button"><Search size={16} /> Search and filter</button>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr>{config.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
          </table>
        </div>
        <div className="service-empty-state">
          <span className="service-empty-icon" aria-hidden="true"><Icon size={22} /></span>
          <h3>{config.emptyTitle}</h3>
          <p>{config.emptyDescription}</p>
          <button className="service-outline-button" type="button"><Plus size={15} /> Create first record</button>
        </div>
      </section>
    </div>
  );
}
