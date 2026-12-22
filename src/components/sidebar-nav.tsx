"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  ChevronLeft,
  ClipboardList,
  Coins,
  Gift,
  Hammer,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  Package,
  PackageCheck,
  Settings,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  UserRoundCog,
  UsersRound,
  Warehouse,
  Wallet,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";
import {
  dashboardAreaNames,
  dashboardHomeHrefs,
  managementAreaPermissions,
  managementDashboards,
  type DashboardArea,
} from "@/lib/management-dashboards";

export type { DashboardArea } from "@/lib/management-dashboards";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  permission?: Permission;
  disabled?: boolean;
  highlight?: boolean;
  activeWhen?: (pathname: string) => boolean;
};

const itemsByArea: Record<DashboardArea, NavItem[]> = {
  overview: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, group: "Workspace" },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell, group: "Workspace" },
    { href: "/dashboard/ecommerce-management", label: "Ecommerce Management", icon: ShoppingBag, group: "Commerce", permission: "dashboard.ecommerce.read" },
    { href: "/dashboard/artisan-management", label: "Artisan Management", icon: Hammer, group: "Commerce", permission: "dashboard.artisans.read" },
    { href: "/dashboard/marketplace", label: "Marketplace", icon: Store, group: "Services" },
    { href: "/dashboard/services/accommodation", label: "Accommodation", icon: Building2, group: "Hospitality & Experiences", permission: "services.read" },
    { href: "/dashboard/services/food", label: "Food", icon: Package, group: "Hospitality & Experiences", permission: "services.read" },
    { href: "/dashboard/services/events", label: "Events", icon: ClipboardList, group: "Hospitality & Experiences", permission: "services.read" },
    { href: "/dashboard/services/free-giveaways", label: "Free Giveaways", icon: Gift, group: "Community", permission: "services.read" },
    { href: "/dashboard/services/community-networking", label: "Community Networking", icon: UsersRound, group: "Community", permission: "services.read" },
    { href: "/dashboard/rewards-management", label: "Rewards Management", icon: BadgeCheck, group: "Community", permission: "dashboard.rewards.read" },
    { href: "/dashboard/services/banner-ad", label: "Banner Ad", icon: Megaphone, group: "Marketing & Growth", permission: "services.read" },
    { href: "/dashboard/services/ads-management", label: "Ads Management", icon: BarChart3, group: "Marketing & Growth", permission: "services.read" },
    { href: "/dashboard/agent-management", label: "Agent Management", icon: UserRoundCog, group: "Marketing & Growth", permission: "dashboard.agents.read" },
    { href: "/dashboard/storage-space-management", label: "Storage Space Management", icon: Warehouse, group: "Hospitality & Experiences", permission: "dashboard.storage.read" },
    { href: "/dashboard/spacekoin-management", label: "SpaceKoin Management", icon: Coins, group: "Platform", permission: "dashboard.spacekoin.read" },
    { href: "/dashboard/communications-apps", label: "Communications & Apps", icon: MessagesSquare, group: "Platform", permission: "dashboard.communications.read" },
    { href: "/dashboard/business-system-management", label: "Business & System Management", icon: Settings, group: "Platform", permission: "dashboard.business.read" },
    { href: "/dashboard/finance", label: "Overview", icon: Wallet, group: "Finance & Accounts", permission: "finance.read" },
    { href: "/dashboard/finance/commissions", label: "Commission Management", icon: Coins, group: "Finance & Accounts", permission: "commission_rules.read" },
    { href: "/dashboard/audit", label: "Reports & Audit Log", icon: ScrollText, group: "Platform", permission: "audit.read" },
    { href: "/dashboard/system-settings", label: "System Settings", icon: Settings, group: "Platform", permission: "dashboard.system_settings.read" },
    { href: "/dashboard/staff", label: "Staff & Access", icon: ShieldCheck, group: "Platform", permission: "staff.read" },
  ],
  ecommerce: managementDashboards.ecommerce.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Ecommerce",
  })),
  artisans: managementDashboards.artisans.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Artisan Services",
  })),
  storage: managementDashboards.storage.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Storage",
  })),
  agents: managementDashboards.agents.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Agents",
  })),
  spacekoin: managementDashboards.spacekoin.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "SpaceKoin",
  })),
  rewards: managementDashboards.rewards.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Rewards",
  })),
  communications: managementDashboards.communications.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Communications",
  })),
  business: managementDashboards.business.sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "Business",
  })),
  "system-settings": managementDashboards["system-settings"].sections.map(({ href, label, icon }) => ({
    href,
    label,
    icon,
    group: "System Settings",
  })),
  marketplace: [
    { href: "/dashboard/marketplace", label: "Overview", icon: LayoutDashboard, group: "Workspace" },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell, group: "Workspace" },
    { href: "/dashboard/users", label: "Customers", icon: UsersRound, group: "Marketplace", permission: "users.read" },
    { href: "/dashboard/vendors", label: "Vendors", icon: BadgeCheck, group: "Marketplace", permission: "vendors.read" },
    {
      href: "/dashboard/products",
      label: "Vendor products",
      icon: Package,
      group: "Marketplace",
      permission: "products.read",
      activeWhen: (pathname) => pathname === "/dashboard/products",
    },
    {
      href: "/dashboard/products/platform",
      label: "SpaciMore Store",
      icon: Store,
      group: "Marketplace",
      permission: "products.read",
      activeWhen: (pathname) => pathname.startsWith("/dashboard/products/platform")
        || pathname === "/dashboard/products/new"
        || /^\/dashboard\/products\/[^/]+\/edit$/.test(pathname),
    },
    { href: "/dashboard/categories", label: "Categories", icon: Tags, group: "Marketplace", permission: "categories.manage" },
    { href: "/dashboard/orders", label: "Orders", icon: ClipboardList, group: "Operations", permission: "orders.read" },
    { href: "/dashboard/fulfillment", label: "Fulfillment", icon: PackageCheck, group: "Operations", permission: "orders.read" },
    { href: "/dashboard/delivery-partners", label: "Riders & delivery partners", icon: Truck, group: "Operations", permission: "delivery_partners.manage" },
    { href: "/dashboard/shipments", label: "Shipments", icon: Building2, group: "Operations", permission: "shipments.read" },
    { href: "/dashboard/warehousing", label: "Merchant Warehousing", icon: Warehouse, group: "Operations", permission: "warehousing.read" },
    { href: "/dashboard/merchant-studio", label: "Merchant Studio", icon: Store, group: "Operations", permission: "warehousing.read" },
    { href: "/dashboard/vendor-earnings", label: "Vendor earnings", icon: BarChart3, group: "Finance", permission: "vendor_earnings.read" },
  ],
};

export function SidebarNav({
  allowedPermissions,
  area,
  onNavigate,
}: {
  allowedPermissions: readonly Permission[];
  area: DashboardArea;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const visibleItems = itemsByArea[area].filter((item) => {
    if (area in managementAreaPermissions) {
      const permission = managementAreaPermissions[area as keyof typeof managementAreaPermissions];
      if (!allowedPermissions.includes(permission)) return false;
    }
    if (!item.permission) return true;
    return allowedPermissions.includes(item.permission);
  });

  return (
    <nav className="sidebar-nav" aria-label={`${dashboardAreaNames[area]} navigation`}>
      {area !== "overview" ? (
        <Link className="back-to-main-link" href={dashboardHomeHrefs.overview} onClick={onNavigate}>
          <span aria-hidden="true" className="back-to-main-icon"><ChevronLeft size={17} strokeWidth={2} /></span>
          <span>Back to main</span>
        </Link>
      ) : null}
      {visibleItems.map((item, index) => {
        const active = item.activeWhen
          ? item.activeWhen(pathname)
          : pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;
        return (
          <div key={`${item.group}-${item.label}`}>
            {(index === 0 || visibleItems[index - 1].group !== item.group) && (
              <p className="sidebar-label">{item.group}</p>
            )}
            {item.disabled ? (
              <span aria-disabled="true" className="sidebar-link sidebar-link-disabled" title="This module is not connected yet">
                <span className="nav-glyph" aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
                {item.label}
                <span className="nav-item-status">Soon</span>
              </span>
            ) : (
              <Link
                aria-current={active && item.highlight !== false ? "page" : undefined}
                className={`sidebar-link${active && item.highlight !== false ? " active" : ""}`}
                href={item.href}
                onClick={onNavigate}
              >
                <span className="nav-glyph" aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
