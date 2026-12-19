import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { NAV_GROUPS } from '../config/navigation';
import { NavId } from '../types';
import { SpaciMoreLogo } from './Logo';

interface SidebarProps {
  activeNav: NavId;
  onSelectNav: (id: NavId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  badges?: Partial<Record<NavId, number>>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  badges = {},
}) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    general: true,
    operations: true,
    reports: true,
    settings: true,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelect = (id: NavId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const renderNavBody = (isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-white border-r border-[#EAEAF0]">
      <div
        className={`h-16 flex items-center border-b border-[#EAEAF0] shrink-0 ${
          collapsed && !isMobileDrawer ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-left cursor-pointer min-w-0"
        >
          <SpaciMoreLogo collapsed={collapsed && !isMobileDrawer} />
        </button>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#777777] hover:bg-[#F3F3F8] hover:text-[#202020]"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#888896] hover:bg-[#F3F3F8] hover:text-[#202020] transition-colors shrink-0 cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {collapsed && !isMobileDrawer && (
        <div className="flex justify-center py-2 border-b border-[#EAEAF0]">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#888896] hover:bg-[#F1EBFF] hover:text-[#8E60FF] transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => {
          const isOpen = openGroups[group.id] ?? true;
          return (
            <div key={group.id}>
              {(!collapsed || isMobileDrawer) && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold tracking-wider text-[#8C8C9A] hover:text-[#202020] uppercase transition-colors cursor-pointer"
                >
                  <span>{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {(isOpen || (collapsed && !isMobileDrawer)) && (
                <ul className="mt-1 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeNav === item.id;
                    const count = badges[item.id];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          title={collapsed && !isMobileDrawer ? item.label : undefined}
                          className={`w-full flex items-center gap-2.5 rounded-lg text-[13px] transition-colors duration-150 cursor-pointer ${
                            collapsed && !isMobileDrawer
                              ? 'justify-center h-9 px-0'
                              : 'h-9 px-2.5 justify-between'
                          } ${
                            active
                              ? 'bg-[#F1EBFF] text-[#8E60FF] font-semibold'
                              : 'text-[#555562] hover:bg-[#F5F5FA] hover:text-[#202020] font-medium'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-[#8E60FF]' : 'text-[#888896]'
                              }`}
                            />
                            {(!collapsed || isMobileDrawer) && (
                              <span className="truncate whitespace-nowrap">{item.label}</span>
                            )}
                          </span>
                          {(!collapsed || isMobileDrawer) && count !== undefined && count > 0 && (
                            <span
                              className={`text-[11px] tabular-nums font-semibold shrink-0 ${
                                active ? 'text-[#8E60FF]' : 'text-[#888896]'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
      <Link
        className={`mx-3 mb-4 flex h-9 shrink-0 items-center rounded-lg text-[13px] font-medium text-[#555562] transition-colors hover:bg-[#F5F5FA] hover:text-[#202020] ${
          collapsed && !isMobileDrawer ? 'justify-center px-0' : 'gap-2.5 px-2.5'
        }`}
        href="/dashboard/marketplace"
        onClick={onCloseMobile}
        title={collapsed && !isMobileDrawer ? 'Back to Admin Dashboard' : undefined}
      >
        <ArrowLeft className="h-4 w-4 shrink-0 text-[#888896]" />
        {(!collapsed || isMobileDrawer) ? <span className="truncate whitespace-nowrap">Back to Admin Dashboard</span> : null}
      </Link>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        {renderNavBody(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#181822]/45 backdrop-blur-[1px]"
          onClick={onCloseMobile}
        >
          <aside className="w-[272px] max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {renderNavBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
