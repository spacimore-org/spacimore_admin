"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  ChartBarBig,
  ClipboardList,
  Gift,
  House,
  LayoutDashboard,
  Megaphone,
  Package,
  PackageCheck,
  Settings,
  ScrollText,
  Store,
  Tags,
  Truck,
  UsersRound,
  Wallet,
  Activity,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

const items: Array<{
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  permission?: Permission;
  disabled?: boolean;
  highlight?: boolean;
}> = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Workspace" },
  { href: "/dashboard/finance", label: "Revenue & Finance", icon: Wallet, group: "Platform", permission: "finance.read" },
  { href: "/dashboard", label: "Accommodation", icon: House, group: "Platform", disabled: true },
  { href: "/dashboard/orders", label: "Marketplace", icon: Store, group: "Platform", permission: "orders.read" },
  { href: "/dashboard", label: "Food", icon: Package, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Events", icon: CalendarDays, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Free Giveaways", icon: Gift, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Community Networking", icon: UsersRound, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Banner Ad", icon: ScrollText, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Ads Management", icon: Megaphone, group: "Platform", disabled: true },
  { href: "/dashboard/users", label: "User & Enforcement", icon: UsersRound, group: "Platform", permission: "users.read" },
  { href: "/dashboard/audit", label: "Reports & Audit Log", icon: ScrollText, group: "Platform", permission: "audit.read" },
  { href: "/dashboard", label: "System Settings", icon: Settings, group: "Platform", disabled: true },
  { href: "/dashboard", label: "Analytics", icon: BarChart3, group: "Overview", highlight: false },
  { href: "/dashboard/finance", label: "Performance Reports", icon: ChartBarBig, group: "Overview", permission: "finance.read", highlight: false },
  { href: "/dashboard/audit", label: "Activity Monitoring", icon: Activity, group: "Overview", permission: "audit.read", highlight: false },
  { href: "/dashboard/products", label: "Ecommerce", icon: Package, group: "Overview", permission: "products.read" },
  { href: "/dashboard/vendor-earnings", label: "Vendor earnings", icon: BarChart3, group: "Operations", permission: "vendor_earnings.read" },
  { href: "/dashboard/fulfillment", label: "Fulfillment", icon: PackageCheck, group: "Operations", permission: "orders.read" },
  { href: "/dashboard/shipments", label: "Shipments", icon: Truck, group: "Operations", permission: "shipments.read" },
  { href: "/dashboard/delivery-partners", label: "Delivery partners", icon: Building2, group: "Operations", permission: "delivery_partners.manage" },
  { href: "/dashboard/orders", label: "Orders", icon: ClipboardList, group: "Operations", permission: "orders.read", highlight: false },
  { href: "/dashboard/vendors", label: "Vendor approvals", icon: BadgeCheck, group: "Operations", permission: "vendors.read" },
  { href: "/dashboard/categories", label: "Categories", icon: Tags, group: "Administration", permission: "categories.manage" },
];

export function SidebarNav({
  allowedPermissions,
  onNavigate,
}: {
  allowedPermissions: readonly Permission[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const visibleItems = items.filter((item) => {
    if (!item.permission) return true;
    return allowedPermissions.includes(item.permission);
  });

  return (
    <nav className="sidebar-nav" aria-label="Admin navigation">
      {visibleItems.map((item, index) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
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
