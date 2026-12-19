"use client";

import { signOutAction } from "@/app/actions";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Bell,
  ClipboardList,
  Menu,
  Package,
  ScrollText,
  Store,
  Tags,
  Truck,
  UserRound,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";
import {
  dashboardAreaNames,
  dashboardHomeHrefs,
  managementAreaPermissions,
  managementDashboards,
} from "@/lib/management-dashboards";
import { SidebarNav, type DashboardArea } from "@/components/sidebar-nav";
import { DashboardSearchProvider, DashboardSearchTrigger } from "@/components/dashboard-search";
import {
  DashboardLocationAndTime,
  DashboardLocationTimeProvider,
} from "@/components/dashboard-location-time";

type MobilePanel = "notifications" | "quick-action" | "account";

type QuickAction = {
  label: string;
  href: string;
  permission?: Permission;
  icon: LucideIcon;
};

const marketplaceQuickActions: QuickAction[] = [
  { label: "Review orders", href: "/dashboard/orders", permission: "orders.read", icon: ClipboardList },
  { label: "Review vendor applications", href: "/dashboard/vendors?status=pending", permission: "vendors.read", icon: BadgeCheck },
  { label: "Review products", href: "/dashboard/products?status=pending", permission: "products.read", icon: Package },
  { label: "Manage categories", href: "/dashboard/categories", permission: "categories.manage", icon: Tags },
  { label: "Manage shipments", href: "/dashboard/shipments", permission: "shipments.read", icon: Truck },
];

const overviewQuickActions: QuickAction[] = [
  { label: "Open Marketplace", href: "/dashboard/marketplace", icon: Store },
  { label: "Open Revenue & Finance", href: "/dashboard/finance", permission: "finance.read", icon: Wallet },
  { label: "Open Reports & Audit Log", href: "/dashboard/audit", permission: "audit.read", icon: ScrollText },
  { label: "Manage staff & access", href: "/dashboard/staff", permission: "staff.read", icon: UserRound },
];

export function ProfileAvatar({
  avatarUrl,
  email,
}: {
  avatarUrl?: string;
  email: string;
}) {
  const initial = email.slice(0, 1).toUpperCase() || "A";

  return (
    <span
      aria-label={avatarUrl ? "Administrator profile photo" : `Administrator profile, ${initial}`}
      className="admin-profile-avatar"
      role="img"
      style={{ backgroundImage: avatarUrl ? `url(${JSON.stringify(avatarUrl)})` : undefined }}
    >
      {avatarUrl ? null : initial}
    </span>
  );
}

export function MobileNavigation({
  allowedPermissions,
  email,
  avatarUrl,
  area,
  unreadNotifications,
}: {
  allowedPermissions: readonly Permission[];
  email: string;
  avatarUrl?: string;
  area: DashboardArea;
  unreadNotifications: number | null;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<MobilePanel | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const panelTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseButtonRef = useRef<HTMLButtonElement>(null);
  const panelCloseButtonRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    menuTriggerRef.current?.focus();
  }, []);

  const closePanel = useCallback(() => {
    setActivePanel(null);
    panelTriggerRef.current?.focus();
  }, []);

  const openMenu = (trigger: HTMLButtonElement) => {
    menuTriggerRef.current = trigger;
    setIsMenuOpen(true);
  };

  const openPanel = (panel: MobilePanel, trigger: HTMLButtonElement) => {
    panelTriggerRef.current = trigger;
    setActivePanel(panel);
  };

  useEffect(() => {
    if (!isMenuOpen && !activePanel) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isMenuOpen) closeMenu();
      else closePanel();
    };

    window.addEventListener("keydown", handleKeyDown);
    if (isMenuOpen) drawerCloseButtonRef.current?.focus();
    else panelCloseButtonRef.current?.focus();
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePanel, closeMenu, closePanel, isMenuOpen]);

  const areaQuickActions: QuickAction[] = area === "marketplace"
    ? marketplaceQuickActions
    : area === "overview"
      ? overviewQuickActions
      : managementDashboards[area].sections.slice(1, 6).map(({ href, icon, label }) => ({
        label,
        href,
        icon,
        permission: managementAreaPermissions[area],
      }));
  const availableQuickActions = areaQuickActions.filter(({ permission }) =>
    !permission || allowedPermissions.includes(permission),
  );
  const panelTitle = activePanel === "quick-action"
    ? "Quick actions"
    : activePanel === "account"
      ? "Account"
      : "Notifications";

  return (
    <div className="mobile-navigation">
      <header className="mobile-app-header">
        <div className="mobile-header-topline">
          <button
            aria-controls="mobile-navigation-drawer"
            aria-expanded={isMenuOpen}
            aria-label="Open navigation menu"
            className="mobile-header-menu"
            onClick={(event) => openMenu(event.currentTarget)}
            type="button"
          >
            <Menu aria-hidden="true" size={21} />
          </button>
          <div className="mobile-header-actions">
            <DashboardSearchTrigger mode="mobile" />
            <Link
              aria-label={unreadNotifications === null
                ? "Notifications unavailable"
                : unreadNotifications ? `View notifications, ${unreadNotifications} unread` : "View notifications"}
              className="mobile-header-icon"
              href="/dashboard/notifications"
            >
              <Bell aria-hidden="true" size={19} />
              {unreadNotifications === null ? (
                <span className="admin-notification-badge is-unavailable">!</span>
              ) : unreadNotifications ? (
                <span className="admin-notification-badge">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
              ) : null}
            </Link>
            <button
              aria-label="Open account menu"
              className="mobile-avatar-button"
              onClick={(event) => openPanel("account", event.currentTarget)}
              type="button"
            >
              <ProfileAvatar avatarUrl={avatarUrl} email={email} />
            </button>
          </div>
        </div>
        <div className="mobile-header-meta">
          <DashboardLocationAndTime iconSize={15} />
        </div>
      </header>

      {isMenuOpen ? (
        <div className="mobile-nav-overlay">
          <button
            aria-label="Close navigation menu"
            className="mobile-nav-backdrop"
            onClick={closeMenu}
            tabIndex={-1}
            type="button"
          />
          <aside
            aria-labelledby="mobile-navigation-title"
            aria-modal="true"
            className="mobile-nav-drawer"
            id="mobile-navigation-drawer"
            role="dialog"
          >
            <div className="mobile-nav-heading">
              <h2 id="mobile-navigation-title">Navigation</h2>
              <button
                aria-label="Close navigation menu"
                className="mobile-nav-close"
                onClick={closeMenu}
                ref={drawerCloseButtonRef}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            <Link className="sidebar-brand" href={dashboardHomeHrefs[area]} onClick={closeMenu}>
              <span className="brand-symbol">S</span>
              <span>SpaciMore<span className="brand-admin">{dashboardAreaNames[area]}</span></span>
            </Link>
            <SidebarNav allowedPermissions={allowedPermissions} area={area} onNavigate={closeMenu} />
          </aside>
        </div>
      ) : null}

      {activePanel ? (
        <div className="mobile-sheet-overlay">
          <button
            aria-label={`Close ${panelTitle.toLowerCase()} panel`}
            className="mobile-sheet-backdrop"
            onClick={closePanel}
            tabIndex={-1}
            type="button"
          />
          <section
            aria-labelledby="mobile-action-sheet-title"
            aria-modal="true"
            className="mobile-action-sheet"
            id="mobile-action-sheet"
            role="dialog"
          >
            <div className="mobile-nav-heading">
              <h2 id="mobile-action-sheet-title">{panelTitle}</h2>
              <button
                aria-label={`Close ${panelTitle.toLowerCase()} panel`}
                className="mobile-nav-close"
                onClick={closePanel}
                ref={panelCloseButtonRef}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            {activePanel === "notifications" ? (
              <Link className="mobile-action-link" href="/dashboard/notifications" onClick={closePanel}>
                <Bell aria-hidden="true" size={18} />
                <span>
                  View notifications
                  {unreadNotifications === null
                    ? " (count unavailable)"
                    : unreadNotifications ? ` (${unreadNotifications} unread)` : ""}
                </span>
              </Link>
            ) : null}
            {activePanel === "quick-action" ? (
              availableQuickActions.length ? (
                <div className="mobile-quick-actions">
                  {availableQuickActions.map(({ href, icon: Icon, label }) => (
                    <Link className="mobile-action-link" href={href} key={href} onClick={closePanel}>
                      <Icon aria-hidden="true" size={18} />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mobile-inbox-message" role="status">No quick actions are available for your role.</p>
              )
            ) : null}
            {activePanel === "account" ? (
              <>
                <div className="mobile-account-details">
                  <ProfileAvatar avatarUrl={avatarUrl} email={email} />
                  <div>
                    <strong>Administrator</strong>
                    <span>{email || "Admin account"}</span>
                  </div>
                </div>
                <form action={signOutAction}>
                  <button className="mobile-account-signout" type="submit">Sign out</button>
                </form>
              </>
            ) : null}
          </section>
        </div>
      ) : null}

      <nav aria-label="Mobile navigation" className="mobile-bottom-nav">
        <button
          aria-controls="mobile-navigation-drawer"
          aria-expanded={isMenuOpen}
          className="mobile-bottom-nav-item"
          onClick={(event) => openMenu(event.currentTarget)}
          type="button"
        >
          <Menu aria-hidden="true" size={20} />
          <span>Menu</span>
        </button>
        <button
          aria-controls="mobile-action-sheet"
          aria-expanded={activePanel === "notifications"}
          className="mobile-bottom-nav-item"
          onClick={(event) => openPanel("notifications", event.currentTarget)}
          type="button"
        >
          <Bell aria-hidden="true" size={20} />
          <span>Alerts</span>
          {unreadNotifications ? <span className="mobile-bottom-notification-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span> : null}
        </button>
        <button
          aria-controls="mobile-action-sheet"
          aria-expanded={activePanel === "quick-action"}
          className="mobile-bottom-nav-item"
          onClick={(event) => openPanel("quick-action", event.currentTarget)}
          type="button"
        >
          <Zap aria-hidden="true" size={20} />
          <span>Quick Action</span>
        </button>
        <button
          aria-controls="mobile-action-sheet"
          aria-expanded={activePanel === "account"}
          className="mobile-bottom-nav-item"
          onClick={(event) => openPanel("account", event.currentTarget)}
          type="button"
        >
          <UserRound aria-hidden="true" size={20} />
          <span>Account</span>
        </button>
      </nav>
    </div>
  );
}

export function DashboardHeader({
  allowedPermissions,
  email,
  avatarUrl,
  area,
  unreadNotifications,
}: {
  allowedPermissions: readonly Permission[];
  email: string;
  avatarUrl?: string;
  area: DashboardArea;
  unreadNotifications: number | null;
}) {
  return (
    <DashboardSearchProvider allowedPermissions={allowedPermissions}>
      <DashboardLocationTimeProvider>
        <MobileNavigation
          allowedPermissions={allowedPermissions}
          area={area}
          avatarUrl={avatarUrl}
          email={email}
          unreadNotifications={unreadNotifications}
        />
        <header className="topbar">
          <div className="topbar-left">
            <DashboardLocationAndTime iconSize={16} />
          </div>
          <div className="topbar-actions">
            <DashboardSearchTrigger mode="desktop" />
            <Link
              aria-label={unreadNotifications === null
                ? "Notifications unavailable"
                : unreadNotifications ? `View notifications, ${unreadNotifications} unread` : "View notifications"}
              className="topbar-icon-button"
              href="/dashboard/notifications"
            >
              <Bell aria-hidden="true" size={19} />
              {unreadNotifications === null ? (
                <span className="admin-notification-badge is-unavailable">!</span>
              ) : unreadNotifications ? (
                <span className="admin-notification-badge">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
              ) : null}
            </Link>
            <ProfileAvatar avatarUrl={avatarUrl} email={email} />
          </div>
        </header>
      </DashboardLocationTimeProvider>
    </DashboardSearchProvider>
  );
}
