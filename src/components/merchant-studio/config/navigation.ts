import React from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CalendarCheck2,
  ClipboardList,
  CreditCard,
  GitCompareArrows,
  HelpCircle,
  Layers,
  LayoutDashboard,
  MessageSquare,
  PackageCheck,
  Percent,
  Settings,
  Store,
  TrendingUp,
  Users,
  Warehouse,
} from 'lucide-react';
import { NavId } from '../types';

export interface NavItemConfig {
  id: NavId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'general',
    label: 'General',
    items: [
      { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
      { id: 'merchants', label: 'Merchant Management', icon: Store },
      { id: 'providers', label: 'Storage Providers', icon: Building2 },
      { id: 'spaces', label: 'Storage Spaces', icon: Warehouse },
      { id: 'tiers', label: 'Preference Tiers', icon: Layers },
      { id: 'requests', label: 'Storage Requests', icon: ClipboardList },
      { id: 'bookings', label: 'Storage Bookings', icon: CalendarCheck2 },
      { id: 'inventory', label: 'Inventory Monitoring', icon: Boxes },
      { id: 'payments', label: 'Payments & Transactions', icon: CreditCard },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    items: [
      { id: 'matching', label: 'Space Matching', icon: GitCompareArrows },
      { id: 'communications', label: 'Provider Communications', icon: MessageSquare },
      { id: 'retrievals', label: 'Retrieval Requests', icon: PackageCheck },
      { id: 'disputes', label: 'Complaints & Disputes', icon: AlertTriangle },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    items: [
      { id: 'analytics', label: 'Business Analytics', icon: BarChart3 },
      { id: 'revenue', label: 'Revenue Reports', icon: TrendingUp },
      { id: 'booking-reports', label: 'Booking Reports', icon: Users },
      { id: 'provider-performance', label: 'Provider Performance', icon: Award },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    items: [
      { id: 'settings', label: 'Platform Settings', icon: Settings },
      { id: 'pricing', label: 'Pricing & Commission', icon: Percent },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'support', label: 'Help & Support', icon: HelpCircle },
    ],
  },
];

export function getNavMeta(id: NavId): { group: string; label: string } {
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => i.id === id);
    if (found) return { group: g.label, label: found.label };
  }
  return { group: 'General', label: 'Dashboard Overview' };
}
