"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Package,
  PackageCheck,
  ScrollText,
  Tags,
  Truck,
  UsersRound,
  Wallet,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

const items: Array<{
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  permission?: Permission;
}> = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, group: "Workspace" },
  { href: "/dashboard/finance", label: "Finance", icon: Wallet, group: "Operations", permission: "finance.read" },
  { href: "/dashboard/vendor-earnings", label: "Vendor earnings", icon: BarChart3, group: "Operations", permission: "vendor_earnings.read" },
  { href: "/dashboard/fulfillment", label: "Fulfillment", icon: PackageCheck, group: "Operations", permission: "orders.read" },
  { href: "/dashboard/shipments", label: "Shipments", icon: Truck, group: "Operations", permission: "shipments.read" },
  { href: "/dashboard/delivery-partners", label: "Delivery partners", icon: Building2, group: "Operations", permission: "delivery_partners.manage" },
  { href: "/dashboard/orders", label: "Orders", icon: ClipboardList, group: "Operations", permission: "orders.read" },
  { href: "/dashboard/vendors", label: "Vendor approvals", icon: BadgeCheck, group: "Operations", permission: "vendors.read" },
  { href: "/dashboard/products", label: "Products", icon: Package, group: "Operations", permission: "products.read" },
  { href: "/dashboard/users", label: "User directory", icon: UsersRound, group: "Administration", permission: "users.read" },
  { href: "/dashboard/categories", label: "Categories", icon: Tags, group: "Administration", permission: "categories.manage" },
  { href: "/dashboard/audit", label: "Audit log", icon: ScrollText, group: "Administration", permission: "audit.read" },
];

export function SidebarNav({ allowedPermissions }: { allowedPermissions: readonly Permission[] }) {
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
          <div key={item.href}>
            {(index === 0 || visibleItems[index - 1].group !== item.group) && (
              <p className="sidebar-label">{item.group}</p>
            )}
            <Link
              aria-current={active ? "page" : undefined}
              className={`sidebar-link${active ? " active" : ""}`}
              href={item.href}
            >
              <span className="nav-glyph" aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
              {item.label}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
