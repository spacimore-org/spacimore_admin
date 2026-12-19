import {
  BadgeCheck,
  BadgePercent,
  BarChart3,
  Bell,
  ArrowLeftRight,
  CalendarDays,
  ClipboardList,
  Coins,
  Activity,
  FileText,
  Gift,
  Hammer,
  History,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  Monitor,
  Package,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  Settings,
  Tags,
  Truck,
  UsersRound,
  WalletCards,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export type ManagementArea =
  | "ecommerce"
  | "artisans"
  | "storage"
  | "agents"
  | "spacekoin"
  | "rewards"
  | "communications"
  | "business"
  | "system-settings";
export type DashboardArea = "overview" | "marketplace" | ManagementArea;

export const managementAreaPermissions: Record<ManagementArea, Permission> = {
  ecommerce: "dashboard.ecommerce.read",
  artisans: "dashboard.artisans.read",
  storage: "dashboard.storage.read",
  agents: "dashboard.agents.read",
  spacekoin: "dashboard.spacekoin.read",
  rewards: "dashboard.rewards.read",
  communications: "dashboard.communications.read",
  business: "dashboard.business.read",
  "system-settings": "dashboard.system_settings.read",
};

export const dashboardAreaNames: Record<DashboardArea, string> = {
  overview: "Overview",
  marketplace: "Marketplace",
  ecommerce: "Ecommerce Management",
  artisans: "Artisan Management",
  storage: "Storage Space Management",
  agents: "Agent Management",
  spacekoin: "SpaceKoin Management",
  rewards: "Rewards Management",
  communications: "Communications & Apps",
  business: "Business & System Management",
  "system-settings": "System Settings",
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
  communications: "/dashboard/communications-apps",
  business: "/dashboard/business-system-management",
  "system-settings": "/dashboard/system-settings",
};

export type ManagementSection = {
  slug: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  scope?: string;
  previewItems?: string[];
};

type ManagementDashboardConfig = {
  title: string;
  category: string;
  description: string;
  accent: "orange" | "gold" | "green" | "blue" | "slate";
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
  communications: {
    title: "Communications & Apps",
    category: "Platform",
    description: "A standalone workspace for platform messaging, support and collaboration tools.",
    accent: "blue",
    metrics: [
      { label: "Notifications", value: "—", note: "No notification data connected", icon: Bell },
      { label: "Support conversations", value: "—", note: "No support data connected", icon: MessagesSquare },
      { label: "Scheduled events", value: "—", note: "No scheduling data connected", icon: CalendarDays },
      { label: "Forms", value: "—", note: "No form data connected", icon: FileText },
    ],
    sections: makeSections("/dashboard/communications-apps", [
      { slug: "", label: "Overview", description: "Communications activity and workspace status.", icon: LayoutDashboard },
      { slug: "mail-notifications", label: "Mail & Notifications", description: "Manage platform email and notification activity.", icon: Bell },
      { slug: "livechat-support", label: "Livechat & Support", description: "Review support conversations and live chat activity.", icon: MessagesSquare },
      { slug: "file-management", label: "File Management", description: "Organize platform files and shared documents.", icon: FileText },
      { slug: "calendar-scheduling", label: "Calendar & Scheduling", description: "Manage calendars, schedules and upcoming events.", icon: CalendarDays },
      { slug: "task-management", label: "Task Management", description: "Track tasks and work queues.", icon: ClipboardList },
      { slug: "forms-applications", label: "Forms & Applications", description: "Manage submitted forms and applications.", icon: FileText },
    ]),
  },
  "system-settings": {
    title: "System Settings",
    category: "Platform Administration",
    description: "Shared configuration workspace for the SpaciMore web and mobile apps.",
    accent: "slate",
    metrics: [
      { label: "Platform configuration", value: "—", note: "Settings API not connected", icon: Settings },
      { label: "Web app", value: "—", note: "Settings API not connected", icon: Monitor },
      { label: "Mobile app", value: "—", note: "Settings API not connected", icon: Smartphone },
      { label: "Access & audit", value: "—", note: "Settings API not connected", icon: ShieldCheck },
    ],
    sections: makeSections("/dashboard/system-settings", [
      { slug: "", label: "Platform Overview", description: "Review shared web and mobile configuration status.", icon: LayoutDashboard },
      {
        slug: "general-settings",
        label: "General Settings",
        description: "Shared platform identity, locale and regional defaults.",
        icon: Settings,
        scope: "Shared",
        previewItems: ["Platform name", "Branding", "Default language", "Time zone", "Supported regions"],
      },
      {
        slug: "web-app-settings",
        label: "Web App Settings",
        description: "Configuration specific to the SpaciMore web application.",
        icon: Monitor,
        scope: "Web app",
        previewItems: ["Web availability", "Maintenance mode", "Site navigation", "Web feature availability"],
      },
      {
        slug: "mobile-app-settings",
        label: "Mobile App Settings",
        description: "Configuration specific to the SpaciMore mobile applications.",
        icon: Smartphone,
        scope: "Mobile app",
        previewItems: ["App availability", "Minimum supported version", "Recommended version", "Update notice"],
      },
      {
        slug: "features-access",
        label: "Features & Access",
        description: "Manage feature availability, roles and permissions across the platform.",
        icon: ShieldCheck,
        scope: "Web & mobile",
        previewItems: ["Feature flags", "Module availability", "Admin roles", "Permission policies"],
      },
      {
        slug: "audit-log",
        label: "Audit Log",
        description: "Review the history of system configuration changes.",
        icon: History,
        scope: "Web & mobile",
        previewItems: ["Setting changes", "Changed by", "Date and time", "Change summary"],
      },
    ]),
  },
  business: {
    title: "Business & System Management",
    category: "Platform",
    description: "A standalone workspace for business operations, teams and platform analytics.",
    accent: "slate",
    metrics: [
      { label: "Business records", value: "—", note: "No business data connected", icon: UsersRound },
      { label: "Projects", value: "—", note: "No project data connected", icon: ClipboardList },
      { label: "Operations", value: "—", note: "No operations data connected", icon: Truck },
      { label: "Analytics", value: "—", note: "No analytics data connected", icon: BarChart3 },
    ],
    sections: makeSections("/dashboard/business-system-management", [
      { slug: "", label: "Business Overview", description: "Business operations and workspace status.", icon: LayoutDashboard },
      { slug: "crm", label: "CRM", description: "Manage customer relationships and business contacts.", icon: UsersRound },
      { slug: "project-management", label: "Project Management", description: "Organize projects, owners and delivery status.", icon: ClipboardList },
      { slug: "hr-management", label: "HR Management", description: "Manage workforce records and HR operations.", icon: UsersRound },
      { slug: "marketing-management", label: "Marketing Management", description: "Coordinate marketing operations and campaigns.", icon: Megaphone },
      { slug: "logistics-management", label: "Logistics Management", description: "Monitor logistics and operational workflows.", icon: Truck },
      { slug: "saas-management", label: "Saas Management", description: "Manage SaaS services and platform subscriptions.", icon: Wrench },
      { slug: "charts-data-analytics", label: "Charts & Data Analytics", description: "Review business charts and analytics workspace.", icon: BarChart3 },
    ]),
  },
};

export function getManagementSection(area: ManagementArea, slug: string): ManagementSection | undefined {
  return managementDashboards[area].sections.find((section) => section.slug === slug);
}
