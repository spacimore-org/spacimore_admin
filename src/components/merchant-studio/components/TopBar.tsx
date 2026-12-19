import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  CalendarCheck2,
  ChevronDown,
  ClipboardList,
  HelpCircle,
  Menu,
  Search,
  Settings,
  Store,
  Warehouse,
} from 'lucide-react';
import { getNavMeta } from '../config/navigation';
import {
  AppNotification,
  Merchant,
  NavId,
  Provider,
  StorageBooking,
  StorageRequest,
  StorageSpace,
} from '../types';

interface TopBarProps {
  activeNav: NavId;
  email: string;
  onSelectNav: (id: NavId, entityId?: string) => void;
  onOpenMobileMenu: () => void;
  merchants: Merchant[];
  providers: Provider[];
  spaces: StorageSpace[];
  requests: StorageRequest[];
  bookings: StorageBooking[];
  notifications: AppNotification[];
  onMarkAllNotificationsRead: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeNav,
  email,
  onSelectNav,
  onOpenMobileMenu,
  merchants,
  providers,
  spaces,
  requests,
  bookings,
  notifications,
  onMarkAllNotificationsRead,
}) => {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const meta = getNavMeta(activeNav);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: {
      key: string;
      kind: string;
      title: string;
      subtitle: string;
      nav: NavId;
      id: string;
      icon: React.ReactNode;
    }[] = [];

    merchants
      .filter(
        (m) =>
          m.businessName.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.contactPerson.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((m) =>
        items.push({
          key: `m-${m.id}`,
          kind: 'Merchant',
          title: m.businessName,
          subtitle: `${m.id} · ${m.city}`,
          nav: 'merchants',
          id: m.id,
          icon: <Store className="w-3.5 h-3.5" />,
        })
      );

    providers
      .filter(
        (p) =>
          p.businessName.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((p) =>
        items.push({
          key: `p-${p.id}`,
          kind: 'Provider',
          title: p.businessName,
          subtitle: `${p.id} · ${p.city}`,
          nav: 'providers',
          id: p.id,
          icon: <Building2 className="w-3.5 h-3.5" />,
        })
      );

    spaces
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((s) =>
        items.push({
          key: `s-${s.id}`,
          kind: 'Space',
          title: s.name,
          subtitle: `${s.id} · ${s.category} · ${s.location}`,
          nav: 'spaces',
          id: s.id,
          icon: <Warehouse className="w-3.5 h-3.5" />,
        })
      );

    requests
      .filter(
        (r) =>
          r.productName.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.preferredLocation.toLowerCase().includes(q)
      )
      .slice(0, 2)
      .forEach((r) =>
        items.push({
          key: `r-${r.id}`,
          kind: 'Request',
          title: `${r.id} — ${r.productName}`,
          subtitle: `${r.requiredCapacitySqm} sqm · ${r.preferredLocation}`,
          nav: 'requests',
          id: r.id,
          icon: <ClipboardList className="w-3.5 h-3.5" />,
        })
      );

    bookings
      .filter((b) => b.id.toLowerCase().includes(q) || b.checkInCode.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((b) =>
        items.push({
          key: `b-${b.id}`,
          kind: 'Booking',
          title: `${b.id} (${b.status})`,
          subtitle: `${b.allocatedSqm} sqm · ${b.checkInCode}`,
          nav: 'bookings',
          id: b.id,
          icon: <CalendarCheck2 className="w-3.5 h-3.5" />,
        })
      );

    return items.slice(0, 8);
  }, [query, merchants, providers, spaces, requests, bookings]);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#EAEAF0] px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden w-9 h-9 rounded-lg border border-[#EAEAF0] flex items-center justify-center text-[#555562] hover:bg-[#F5F5FA] shrink-0 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11.5px] text-[#888896] whitespace-nowrap">
            <span>{meta.group}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#555562] font-medium truncate">{meta.label}</span>
          </div>
          <div className="sm:hidden font-display text-[15px] font-semibold text-[#202020] truncate">
            {meta.label}
          </div>
        </div>
      </div>

      {/* Global Search */}
      <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md mx-2">
        <Search className="w-4 h-4 text-[#888896] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchFocused(true);
          }}
          placeholder="Search merchants, providers, spaces, bookings..."
          className="w-full h-9 pl-9 pr-3 text-[13px] bg-[#F8F9FC] border border-[#EAEAF0] rounded-lg text-[#202020] placeholder:text-[#9999A6] focus:bg-white focus:border-[#8E60FF] transition-colors outline-none"
        />

        {searchFocused && query.trim() && (
          <div className="absolute left-0 right-0 top-11 bg-white border border-[#EAEAF0] rounded-xl shadow-[0_12px_32px_rgba(24,24,34,0.12)] overflow-hidden z-40">
            {results.length === 0 ? (
              <div className="px-4 py-6 text-center text-[13px] text-[#777777]">
                No matches found for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <ul className="divide-y divide-[#F0F0F5]">
                {results.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectNav(item.nav, item.id);
                        setSearchFocused(false);
                        setQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8F6FF] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-md bg-[#F1EBFF] text-[#8E60FF] flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#202020] truncate">
                            {item.title}
                          </div>
                          <div className="text-[11.5px] text-[#777777] truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-[#888896] shrink-0">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 text-[12.5px] text-[#666675] whitespace-nowrap pr-2 border-r border-[#EAEAF0]">
          <Calendar className="w-3.5 h-3.5 text-[#888896]" />
          <span className="tabular-nums">{formattedDate}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelectNav('support')}
          aria-label="Help and support"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#555562] hover:bg-[#F5F5FA] hover:text-[#202020] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-[18px] h-[18px]" />
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[#555562] hover:bg-[#F5F5FA] hover:text-[#202020] transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#8E60FF] text-white text-[10px] font-semibold leading-4 text-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 bg-white border border-[#EAEAF0] rounded-xl shadow-[0_12px_32px_rgba(24,24,34,0.12)] overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#EAEAF0] flex items-center justify-between">
                <span className="font-display text-[13.5px] font-semibold text-[#202020]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[12px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <ul className="max-h-72 overflow-y-auto divide-y divide-[#F2F2F7]">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectNav(n.targetNav);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-[#F8F6FF] transition-colors cursor-pointer ${
                        !n.read ? 'bg-[#FAF8FF]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[#202020]">{n.title}</span>
                        <span className="text-[11px] text-[#888896] shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-[12px] text-[#666675] mt-0.5 leading-snug">{n.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  onSelectNav('notifications');
                  setNotifOpen(false);
                }}
                className="w-full py-2.5 text-[12px] font-medium text-[#8E60FF] border-t border-[#EAEAF0] hover:bg-[#FAF8FF] cursor-pointer"
              >
                Manage notification settings
              </button>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative pl-1">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2.5 py-1 pl-1 pr-2 rounded-lg hover:bg-[#F5F5FA] transition-colors cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full border border-[#EAEAF0] bg-[#F1EBFF] text-[#6E56B5] flex items-center justify-center text-[12px] font-semibold shrink-0">
              {email.trim().slice(0, 1).toUpperCase() || "A"}
            </span>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-[12.5px] font-semibold text-[#202020] whitespace-nowrap">
                Admin staff
              </div>
              <div className="text-[11px] text-[#777777] whitespace-nowrap">{email}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#888896] hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 bg-white border border-[#EAEAF0] rounded-xl shadow-[0_12px_32px_rgba(24,24,34,0.12)] py-1.5 z-40">
              <div className="px-3.5 py-2 border-b border-[#F0F0F5]">
                <div className="text-[13px] font-semibold text-[#202020]">Admin staff</div>
                <div className="text-[11.5px] text-[#777777]">{email}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectNav('pricing');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#444450] hover:bg-[#F8F6FF] hover:text-[#202020] cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#888896]" />
                <span>Pricing & Commission</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
