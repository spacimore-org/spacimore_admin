import {
  BadgeCheck,
  BadgePercent,
  BarChart3,
  ArrowLeftRight,
  CalendarDays,
  ClipboardList,
  Coins,
  Activity,
  FileText,
  Gift,
  Hammer,
  LayoutDashboard,
  Package,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Share2,
  Star,
  Tags,
  UsersRound,
  WalletCards,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type ManagementArea = "ecommerce" | "artisans" | "storage" | "agents" | "spacekoin" | "rewards";
export type DashboardArea = "overview" | "marketplace" | ManagementArea;

export const dashboardAreaNames: Record<DashboardArea, string> = {
  overview: "Overview",
  marketplace: "Marketplace",
  ecommerce: "Ecommerce Management",
  artisans: "Artisan Management",
  storage: "Storage Space Management",
  agents: "Agent Management",
  spacekoin: "SpaceKoin Management",
  rewards: "Rewards Management",
};

export const dashboardHomeHrefs: Record<DashboardArea, string> = {
  overview: "/dashboard",
  marketplace: "/dashboard/marketplace",
  ecommerce: "/dashboard/ecommerce-management",
  artisans: "/dashboard/artisan-management",
  storage: "/dashboard/storage-space-management",
  agents: "/dashboard/agent-management",
  spacekoin: "/dashboard/spacekoin-management",
  rewards: "/dashboard/rewards-management",
};

export type ManagementSection = {
  slug: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

type ManagementDashboardConfig = {
  title: string;
  category: string;
  description: string;
  accent: "orange" | "gold" | "green" | "blue";
  metrics: Array<{ label: string; value: string; note: string; icon: LucideIcon }>;
  sections: ManagementSection[];
};

function makeSections(
  rootHref: string,
  sections: Array<Omit<ManagementSection, "href">>,
): ManagementSection[] {
  return sections.map((section) => ({
    ...section,
    href: section.slug ? `${rootHref}/${section.slug}` : rootHref,
  }));
}

export const managementDashboards: Record<ManagementArea, ManagementDashboardConfig> = {
  ecommerce: {
    title: "Ecommerce Management",
    category: "Commerce",
    description: "A standalone workspace for ecommerce operations, separate from Marketplace.",
    accent: "orange",
    metrics: [
      { label: "Orders", value: "—", note: "No ecommerce data connected", icon: ClipboardList },
      { label: "Products", value: "—", note: "No ecommerce catalog connected", icon: Package },
      { label: "Customers", value: "—", note: "No customer data connected", icon: UsersRound },
      { label: "Payments", value: "—", note: "No payment data connected", icon: WalletCards },
    ],
    sections: makeSections("/dashboard/ecommerce-management", [
      { slug: "", label: "Overview", description: "Ecommerce activity and workspace status.", icon: LayoutDashboard },
      { slug: "orders-management", label: "Orders Management", description: "Review orders and monitor order workflows.", icon: ClipboardList },
      { slug: "products-management", label: "Products Management", description: "Manage the ecommerce product catalog.", icon: Package },
      { slug: "categories-management", label: "Categories Management", description: "Organize products into ecommerce categories.", icon: Tags },
      { slug: "customers-management", label: "Customers Management", description: "View and manage ecommerce customer records.", icon: UsersRound },
      { slug: "invoices-payments", label: "Invoices & Payments", description: "Review invoices and payment activity.", icon: Receipt },
      { slug: "refunds-disputes", label: "Refunds & Disputes", description: "Track refund requests and payment disputes.", icon: RotateCcw },
      { slug: "shopping-cart-monitoring", label: "Shopping Cart Monitoring", description: "Monitor cart activity and checkout progress.", icon: ShoppingCart },
      { slug: "promotions-discounts", label: "Promotions & Discounts", description: "Manage ecommerce offers and discount campaigns.", icon: BadgePercent },
    ]),
  },
  artisans: {
    title: "Artisan Management",
    category: "Artisan Services",
    description: "A standalone workspace for artisan services and bookings, separate from Marketplace.",
    accent: "gold",
    metrics: [
      { label: "Artisans", value: "—", note: "No artisan data connected", icon: Hammer },
      { label: "Applications", value: "—", note: "No application data connected", icon: FileText },
      { label: "Bookings", value: "—", note: "No booking data connected", icon: CalendarDays },
      { label: "Payments", value: "—", note: "No artisan payment data connected", icon: WalletCards },
    ],
    sections: makeSections("/dashboard/artisan-management", [
      { slug: "", label: "Overview", description: "Artisan activity and workspace status.", icon: LayoutDashboard },
      { slug: "artisans-management", label: "Artisans Management", description: "Manage artisan profiles and account activity.", icon: Hammer },
      { slug: "artisan-applications", label: "Artisan Applications", description: "Review incoming artisan applications.", icon: FileText },
      { slug: "artisan-verifications", label: "Artisans Verifications", description: "Review artisan identity and qualification checks.", icon: BadgeCheck },
      { slug: "artisan-directory", label: "Artisan Directory", description: "Browse the artisan directory and profiles.", icon: UsersRound },
      { slug: "artisan-services", label: "Artisan Services", description: "Manage services offered by artisans.", icon: Wrench },
      { slug: "bookings-appointments", label: "Bookings & Appointments", description: "Review upcoming and completed appointments.", icon: CalendarDays },
      { slug: "reviews-ratings", label: "Reviews & Ratings", description: "Monitor customer feedback and service ratings.", icon: Star },
      { slug: "artisans-payments", label: "Artisans Payments", description: "Review artisan payment and settlement activity.", icon: WalletCards },
    ]),
  },
  storage: {
    title: "Storage Space Management",
    category: "Storage Operations",
    description: "A standalone workspace for storage listings, providers, availability and reservations.",
    accent: "green",
    metrics: [
      { label: "Storage listings", value: "—", note: "No storage data connected", icon: Warehouse },
      { label: "Reservations", value: "—", note: "No reservation data connected", icon: CalendarDays },
      { label: "Providers", value: "—", note: "No provider data connected", icon: UsersRound },
      { label: "Occupancy", value: "—", note: "No occupancy data connected", icon: BarChart3 },
    ],
    sections: makeSections("/dashboard/storage-space-management", [
      { slug: "", label: "Overview", description: "Storage activity and workspace status.", icon: LayoutDashboard },
      { slug: "storage-listings", label: "Storage Listings", description: "Review and manage storage spaces listed on the platform.", icon: Warehouse },
      { slug: "storage-applications", label: "Storage Applications", description: "Review applications from storage providers.", icon: FileText },
      { slug: "space-availability", label: "Space Availability", description: "Monitor available capacity and space schedules.", icon: CalendarDays },
      { slug: "reservations-bookings", label: "Reservations & Bookings", description: "Review reservations and booking activity.", icon: ClipboardList },
      { slug: "storage-providers", label: "Storage Providers", description: "Manage storage provider profiles and accounts.", icon: UsersRound },
      { slug: "occupancy-monitoring", label: "Occupancy Monitoring", description: "Monitor storage utilization and occupancy.", icon: BarChart3 },
      { slug: "storage-payments", label: "Storage Payments", description: "Review storage payment and settlement activity.", icon: WalletCards },
    ]),
  },
  agents: {
    title: "Agent Management",
    category: "Agent Operations",
    description: "A standalone workspace for agent onboarding, activities and payouts.",
    accent: "blue",
    metrics: [
      { label: "Agents", value: "—", note: "No agent data connected", icon: UsersRound },
      { label: "Applications", value: "—", note: "No application data connected", icon: FileText },
      { label: "Activities", value: "—", note: "No activity data connected", icon: Activity },
      { label: "Payouts", value: "—", note: "No payout data connected", icon: WalletCards },
    ],
    sections: makeSections("/dashboard/agent-management", [
      { slug: "", label: "Overview", description: "Agent activity and workspace status.", icon: LayoutDashboard },
      { slug: "agent-applications", label: "Agent Applications", description: "Review incoming agent applications.", icon: FileText },
      { slug: "agent-verifications", label: "Agent Verifications", description: "Review agent identity and qualification checks.", icon: BadgeCheck },
      { slug: "agents-directory", label: "Agents Directory", description: "Browse the agent directory and profiles.", icon: UsersRound },
      { slug: "agent-activities", label: "Agent Activities", description: "Monitor agent tasks and activity records.", icon: Activity },
      { slug: "agent-commissions", label: "Agent Commissions", description: "Review commission activity and balances.", icon: Coins },
      { slug: "agents-payouts", label: "Agents Payouts", description: "Review agent payout and settlement activity.", icon: WalletCards },
    ]),
  },
  spacekoin: {
    title: "SpaceKoin Management",
    category: "SpaceKoin",
    description: "A standalone workspace for SpaceKoin users, services, transactions and performance.",
    accent: "gold",
    metrics: [
      { label: "SpaceKoin users", value: "—", note: "No SpaceKoin user data connected", icon: UsersRound },
      { label: "Services", value: "—", note: "No SpaceKoin service data connected", icon: Wrench },
      { label: "Transactions", value: "—", note: "No transaction data connected", icon: ArrowLeftRight },
      { label: "Performance", value: "—", note: "No performance data connected", icon: BarChart3 },
    ],
    sections: makeSections("/dashboard/spacekoin-management", [
      { slug: "", label: "SpaceKoin Overview", description: "SpaceKoin activity and workspace status.", icon: LayoutDashboard },
      { slug: "spacekoin-users", label: "SpaceKoin Users", description: "Browse and manage SpaceKoin user records.", icon: UsersRound },
      { slug: "spacekoin-services", label: "SpaceKoin Services", description: "Manage services that use SpaceKoin.", icon: Wrench },
      { slug: "transactions", label: "Transactions", description: "Review SpaceKoin transaction activity.", icon: ArrowLeftRight },
      { slug: "performance-monitoring", label: "Performance Monitoring", description: "Monitor SpaceKoin performance and system indicators.", icon: BarChart3 },
    ]),
  },
  rewards: {
    title: "Rewards Management",
    category: "Rewards",
    description: "A standalone workspace for rewards points, loyalty programmes and redemptions.",
    accent: "green",
    metrics: [
      { label: "Rewards points", value: "—", note: "No rewards points data connected", icon: Coins },
      { label: "Loyalty programmes", value: "—", note: "No loyalty programme data connected", icon: BadgeCheck },
      { label: "Referrals", value: "—", note: "No referral data connected", icon: Share2 },
      { label: "Redemptions", value: "—", note: "No redemption data connected", icon: Gift },
    ],
    sections: makeSections("/dashboard/rewards-management", [
      { slug: "", label: "Rewards Overview", description: "Rewards activity and workspace status.", icon: LayoutDashboard },
      { slug: "rewards-points", label: "Rewards Points", description: "Review rewards points issuance and balances.", icon: Coins },
      { slug: "loyalty-programmes", label: "Loyalty Programmes", description: "Manage loyalty programmes and member benefits.", icon: BadgeCheck },
      { slug: "referrals-management", label: "Referrals Management", description: "Manage referral activity and programme records.", icon: Share2 },
      { slug: "reward-redemptions", label: "Reward Redemptions", description: "Review rewards claimed and redemption activity.", icon: Gift },
      { slug: "rewards-transactions", label: "Rewards Transactions", description: "Review rewards transactions and adjustments.", icon: ArrowLeftRight },
    ]),
  },
};

export function getManagementSection(area: ManagementArea, slug: string): ManagementSection | undefined {
  return managementDashboards[area].sections.find((section) => section.slug === slug);
}
