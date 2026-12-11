import { signOutAction } from "@/app/actions";
import { DashboardHeader } from "./mobile-dashboard-navigation";
import { SidebarNav, type DashboardArea } from "@/components/sidebar-nav";
import type { Permission } from "@/lib/auth/permissions";
import { dashboardAreaNames, dashboardHomeHrefs } from "@/lib/management-dashboards";
import Link from "next/link";

export function AdminShell({
  children,
  email,
  avatarUrl,
  allowedPermissions,
  area,
  unreadNotifications,
}: Readonly<{
  children: React.ReactNode;
  email: string;
  avatarUrl?: string;
  allowedPermissions: readonly Permission[];
  area: DashboardArea;
  unreadNotifications: number | null;
}>) {
  const homeHref = dashboardHomeHrefs[area];

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <Link className="sidebar-brand" href={homeHref}>
          <span className="brand-symbol">S</span>
          <span>SpaciMore<span className="brand-admin">{dashboardAreaNames[area]}</span></span>
        </Link>
        <SidebarNav allowedPermissions={allowedPermissions} area={area} />
        <div className="sidebar-bottom">
          <p className="sidebar-label">Super Admin Setting</p>
          <div className="sidebar-user">
            <span className="user-avatar">{email.slice(0, 1).toUpperCase() || "A"}</span>
            <span className="sidebar-user-copy">
              <strong>Administrator</strong>
              <span>{email}</span>
            </span>
          </div>
          <form action={signOutAction}>
            <button className="signout-button" type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="main-area">
        <DashboardHeader
          allowedPermissions={allowedPermissions}
          area={area}
          avatarUrl={avatarUrl}
          email={email}
          unreadNotifications={unreadNotifications}
        />
        {children}
      </main>
    </div>
  );
}
