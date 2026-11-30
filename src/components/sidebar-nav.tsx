"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Overview", glyph: "▦" },
  { href: "/dashboard/orders", label: "Orders", glyph: "▤" },
  { href: "/dashboard/products", label: "Products", glyph: "◇" },
  { href: "/dashboard/vendors", label: "Vendor approvals", glyph: "✓" },
  { href: "/dashboard/users", label: "User directory", glyph: "◎" },
  { href: "/dashboard/audit", label: "Audit log", glyph: "☰" },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav" aria-label="Admin navigation">
      <p className="sidebar-label">Marketplace</p>
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={`sidebar-link${active ? " active" : ""}`}
            href={item.href}
            key={item.href}
          >
            <span className="nav-glyph" aria-hidden="true">{item.glyph}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
