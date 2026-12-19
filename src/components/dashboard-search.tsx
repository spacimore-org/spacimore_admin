"use client";

import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle, Search, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Permission } from "@/lib/auth/permissions";
import { managementAreaPermissions, managementDashboards, type ManagementArea } from "@/lib/management-dashboards";

type SearchItem = {
  id: string;
  type: string;
  label: string;
  detail: string;
  href: string;
  permission?: Permission;
};

const DashboardSearchContext = createContext<((trigger: HTMLElement) => void) | null>(null);

export function DashboardSearchTrigger({ mode }: { mode: "desktop" | "mobile" }) {
  const openSearch = useContext(DashboardSearchContext);
  if (!openSearch) throw new Error("DashboardSearchTrigger must be rendered inside DashboardSearchProvider.");

  return (
    <button
      aria-label="Search dashboard"
      className={mode === "desktop" ? "topbar-icon-button dashboard-search-trigger" : "mobile-header-icon"}
      onClick={(event) => openSearch(event.currentTarget)}
      type="button"
    >
      <Search aria-hidden="true" size={19} />
      {mode === "desktop" ? <span className="dashboard-search-shortcut">Ctrl K</span> : null}
    </button>
  );
}

const coreItems: SearchItem[] = [
  { id: "overview", type: "Page", label: "Dashboard overview", detail: "Admin dashboard", href: "/dashboard" },
  { id: "marketplace", type: "Page", label: "Marketplace", detail: "Marketplace workspace", href: "/dashboard/marketplace" },
  { id: "orders", type: "Page", label: "Orders", detail: "Marketplace orders", href: "/dashboard/orders", permission: "orders.read" },
  { id: "customers", type: "Page", label: "Customers", detail: "Marketplace customers", href: "/dashboard/users", permission: "users.read" },
  { id: "vendors", type: "Page", label: "Vendors", detail: "Vendor applications", href: "/dashboard/vendors", permission: "vendors.read" },
  { id: "products", type: "Page", label: "Products", detail: "Marketplace catalog", href: "/dashboard/products", permission: "products.read" },
  { id: "official-store", type: "Page", label: "Official Store", detail: "Platform-owned products", href: "/dashboard/products/platform", permission: "products.read" },
  { id: "categories", type: "Page", label: "Categories", detail: "Marketplace catalog categories", href: "/dashboard/categories", permission: "categories.manage" },
  { id: "shipments", type: "Page", label: "Shipments", detail: "Marketplace fulfillment", href: "/dashboard/shipments", permission: "shipments.read" },
  { id: "merchant-studio", type: "Page", label: "Merchant Studio", detail: "Storage marketplace operations", href: "/dashboard/merchant-studio", permission: "warehousing.read" },
  { id: "fulfillment", type: "Page", label: "Fulfillment", detail: "Order fulfillment queue", href: "/dashboard/fulfillment", permission: "orders.read" },
  { id: "finance", type: "Page", label: "Revenue & Finance", detail: "Marketplace finance", href: "/dashboard/finance", permission: "finance.read" },
  { id: "audit", type: "Page", label: "Reports & Audit Log", detail: "Reports and audit activity", href: "/dashboard/audit", permission: "audit.read" },
  { id: "notifications", type: "Page", label: "Notifications", detail: "Admin notifications", href: "/dashboard/notifications" },
  { id: "system-settings", type: "Page", label: "System Settings", detail: "Web and mobile app settings", href: "/dashboard/system-settings", permission: "dashboard.system_settings.read" },
  { id: "staff", type: "Page", label: "Staff & Access", detail: "Manage staff accounts and roles", href: "/dashboard/staff", permission: "staff.read" },
  { id: "accommodation", type: "Page", label: "Accommodation", detail: "Accommodation workspace", href: "/dashboard/services/accommodation", permission: "services.read" },
  { id: "food", type: "Page", label: "Food", detail: "Food workspace", href: "/dashboard/services/food", permission: "services.read" },
  { id: "events", type: "Page", label: "Events", detail: "Events workspace", href: "/dashboard/services/events", permission: "services.read" },
  { id: "free-giveaways", type: "Page", label: "Free Giveaways", detail: "Giveaways workspace", href: "/dashboard/services/free-giveaways", permission: "services.read" },
  { id: "community-networking", type: "Page", label: "Community Networking", detail: "Community workspace", href: "/dashboard/services/community-networking", permission: "services.read" },
  { id: "banner-ads", type: "Page", label: "Banner Ad", detail: "Banner ads workspace", href: "/dashboard/services/banner-ad", permission: "services.read" },
  { id: "ads-management", type: "Page", label: "Ads Management", detail: "Advertising workspace", href: "/dashboard/services/ads-management", permission: "services.read" },
];

function isSearchItem(value: unknown): value is SearchItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string"
    && typeof item.type === "string"
    && typeof item.label === "string"
    && typeof item.detail === "string"
    && typeof item.href === "string"
    && item.href.startsWith("/dashboard/")
    && !item.href.startsWith("//");
}

function parseSearchResults(value: unknown): SearchItem[] | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const results = (value as Record<string, unknown>).results;
  if (!Array.isArray(results) || !results.every(isSearchItem)) return null;
  return results;
}

function getNavigationItems(allowedPermissions: readonly Permission[]) {
  const managementItems: SearchItem[] = Object.entries(managementDashboards).flatMap(([area, config]) =>
    config.sections.map((section, index) => ({
      id: `${area}-${section.slug || "overview"}`,
      type: "Page",
      label: index === 0 ? config.title : `${config.title} · ${section.label}`,
      detail: config.category,
      href: section.href,
      permission: managementAreaPermissions[area as ManagementArea],
    })),
  );
  const items: SearchItem[] = [];
  const seenHrefs = new Set<string>();
  for (const item of [...coreItems, ...managementItems]) {
    if (item.permission && !allowedPermissions.includes(item.permission)) continue;
    if (seenHrefs.has(item.href)) continue;
    seenHrefs.add(item.href);
    items.push(item);
  }
  return items;
}

export function DashboardSearchProvider({
  allowedPermissions,
  children,
}: {
  allowedPermissions: readonly Permission[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recordResults, setRecordResults] = useState<SearchItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const navigationItems = useMemo(() => getNavigationItems(allowedPermissions), [allowedPermissions]);
  const searchText = query.trim();
  const matchingNavigation = useMemo(() => {
    if (!searchText) return navigationItems.filter(({ id }) =>
      ["overview", "marketplace", "orders", "customers", "products", "system-settings"].includes(id),
    );
    const normalized = searchText.toLocaleLowerCase();
    return navigationItems.filter(({ label, detail }) =>
      `${label} ${detail}`.toLocaleLowerCase().includes(normalized),
    ).slice(0, 8);
  }, [navigationItems, searchText]);
  const selectableItems = useMemo(() => [...matchingNavigation, ...recordResults], [matchingNavigation, recordResults]);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setRecordResults([]);
    setErrorMessage("");
    setActiveIndex(-1);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  const openSearch = useCallback((trigger?: HTMLElement) => {
    triggerRef.current = trigger
      ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setIsOpen(true);
  }, []);

  const selectItem = useCallback((item: SearchItem) => {
    closeSearch();
    router.push(item.href);
  }, [closeSearch, router]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        closeSearch();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [closeSearch, isOpen, openSearch]);

  useEffect(() => {
    if (!isOpen || searchText.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const params = new URLSearchParams({ q: searchText });
        const response = await fetch(`/api/admin/search?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search is temporarily unavailable. Try again.");
        const results = parseSearchResults(await response.json());
        if (!results) throw new Error("Search returned an unexpected response. Try again.");
        setRecordResults(results);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRecordResults([]);
        setErrorMessage(error instanceof Error ? error.message : "Search is temporarily unavailable. Try again.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen, searchText]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && selectableItems.length) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % selectableItems.length);
    } else if (event.key === "ArrowUp" && selectableItems.length) {
      event.preventDefault();
      setActiveIndex((index) => index <= 0 ? selectableItems.length - 1 : index - 1);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const selected = selectableItems[activeIndex];
      if (selected) selectItem(selected);
    }
  };

  return (
    <DashboardSearchContext.Provider value={openSearch}>
      {children}
      <dialog
        aria-labelledby="dashboard-search-title"
        className="dashboard-search-dialog"
        onCancel={(event) => {
          event.preventDefault();
          closeSearch();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSearch();
        }}
        ref={dialogRef}
      >
        <section className="dashboard-search-panel">
          <h2 className="sr-only" id="dashboard-search-title">Search the admin dashboard</h2>
          <div className="dashboard-search-input-row">
            <Search aria-hidden="true" size={20} />
            <label className="sr-only" htmlFor="dashboard-search-input">Search dashboard</label>
            <input
              autoComplete="off"
              id="dashboard-search-input"
              onChange={(event) => {
                setQuery(event.target.value.slice(0, 100));
                setActiveIndex(-1);
                setRecordResults([]);
                setIsLoading(false);
                setErrorMessage("");
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search pages and marketplace records"
              ref={inputRef}
              type="search"
              value={query}
            />
            {isLoading ? <LoaderCircle aria-label="Searching" className="dashboard-search-spinner" size={19} /> : null}
            <button aria-label="Close search" className="dashboard-search-close" onClick={closeSearch} type="button">
              <X aria-hidden="true" size={19} />
            </button>
          </div>
          <div aria-live="polite" className="dashboard-search-results">
            {matchingNavigation.length ? (
              <section className="dashboard-search-group" aria-label="Pages">
                <h2>{searchText ? "Pages" : "Quick links"}</h2>
                {matchingNavigation.map((item, index) => (
                  <button
                    className={`dashboard-search-result${activeIndex === index ? " is-active" : ""}`}
                    key={item.id}
                    onClick={() => selectItem(item)}
                    onMouseEnter={() => setActiveIndex(index)}
                    type="button"
                  >
                    <span className="dashboard-search-result-copy">
                      <strong>{item.label}</strong>
                      <span>{item.detail}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" size={16} />
                  </button>
                ))}
              </section>
            ) : null}
            {recordResults.length ? (
              <section className="dashboard-search-group" aria-label="Marketplace records">
                <h2>Marketplace records</h2>
                {recordResults.map((item, index) => {
                  const itemIndex = matchingNavigation.length + index;
                  return (
                    <button
                      className={`dashboard-search-result${activeIndex === itemIndex ? " is-active" : ""}`}
                      key={item.id}
                      onClick={() => selectItem(item)}
                      onMouseEnter={() => setActiveIndex(itemIndex)}
                      type="button"
                    >
                      <span className="dashboard-search-result-copy">
                        <strong>{item.label}</strong>
                        <span>{item.type} · {item.detail}</span>
                      </span>
                      <ArrowUpRight aria-hidden="true" size={16} />
                    </button>
                  );
                })}
              </section>
            ) : null}
            {errorMessage ? <p className="dashboard-search-message is-error" role="alert">{errorMessage}</p> : null}
            {!errorMessage && searchText.length >= 2 && !isLoading && !selectableItems.length ? (
              <p className="dashboard-search-message">No pages or records match “{searchText}”.</p>
            ) : null}
            {searchText.length === 1 ? <p className="dashboard-search-message">Enter at least 2 characters to search records.</p> : null}
          </div>
          <footer className="dashboard-search-footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
            <span><kbd>Enter</kbd> to open</span>
            <span><kbd>Esc</kbd> to close</span>
          </footer>
        </section>
      </dialog>
    </DashboardSearchContext.Provider>
  );
}
