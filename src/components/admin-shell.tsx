import { signOutAction } from "@/app/actions";
import { SidebarNav } from "@/components/sidebar-nav";
import Link from "next/link";

export function AdminShell({
  children,
  email,
}: Readonly<{
  children: React.ReactNode;
  email: string;
}>) {
  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <Link className="sidebar-brand" href="/dashboard">
          <span className="brand-symbol">S</span>
          <span>SpaciMore<span className="brand-admin"> Admin Center</span></span>
        </Link>
        <SidebarNav />
        <div className="sidebar-bottom">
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
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-label">Admin Dashboard</span>
          </div>
          <span className="topbar-status">Marketplace administration</span>
        </header>
        {children}
      </main>
    </div>
  );
}
