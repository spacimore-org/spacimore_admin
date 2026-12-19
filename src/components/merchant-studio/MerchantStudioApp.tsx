'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { setGlobalNgnRate, formatNgnExact } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ToastContainer, ToastItem } from './components/ui/Primitives';
import { DashboardOverview } from './components/views/DashboardOverview';
import { MerchantsView } from './components/views/MerchantsView';
import {
  BookingsView,
  CommunicationsView,
  DisputesView,
  InventoryView,
  PaymentsView,
  RetrievalsView,
} from './components/views/OperationsViews';
import { PricingPlansView } from './components/views/PricingPlansView';
import { ProvidersView } from './components/views/ProvidersView';
import {
  AnalyticsReportView,
  BookingReportView,
  ProviderPerformanceView,
  RevenueReportView,
} from './components/views/ReportsViews';
import { RequestsView } from './components/views/RequestsView';
import {
  NotificationsSettingsView,
  PlatformSettingsView,
  PricingSettingsView,
  SupportHelpView,
} from './components/views/SettingsViews';
import { SpaceMatchingView } from './components/views/SpaceMatchingView';
import { SpacesView } from './components/views/SpacesView';
import {
  INITIAL_ACTIVITIES,
  INITIAL_BOOKINGS,
  INITIAL_DISPUTES,
  INITIAL_INVENTORY,
  INITIAL_MERCHANTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROVIDERS,
  INITIAL_REQUESTS,
  INITIAL_RETRIEVALS,
  INITIAL_SETTINGS,
  INITIAL_SPACES,
  INITIAL_THREADS,
  INITIAL_TRANSACTIONS,
  STORAGE_PACKAGE_TIERS,
} from './data/mockData';
import {
  ActivityEvent,
  AppNotification,
  BookingStatus,
  DisputeStatus,
  DisputeTicket,
  InventoryItem,
  Merchant,
  NavId,
  PlatformSettings,
  Provider,
  ProviderMessageThread,
  RetrievalRequest,
  RetrievalStatus,
  StorageBooking,
  StorageRequest,
  StorageSpace,
  TransactionRecord,
} from './types';

export default function MerchantStudioApp({ email }: { email: string }) {
  const [activeNav, setActiveNav] = useState<NavId>('dashboard');
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<PlatformSettings>(INITIAL_SETTINGS);

  useEffect(() => {
    setGlobalNgnRate(settings.exchangeRateNgnPerUsd);
  }, [settings.exchangeRateNgnPerUsd]);
  const [merchants, setMerchants] = useState<Merchant[]>(INITIAL_MERCHANTS);
  const [providers, setProviders] = useState<Provider[]>(INITIAL_PROVIDERS);
  const [spaces, setSpaces] = useState<StorageSpace[]>(INITIAL_SPACES);
  const [requests, setRequests] = useState<StorageRequest[]>(INITIAL_REQUESTS);
  const [bookings, setBookings] = useState<StorageBooking[]>(INITIAL_BOOKINGS);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [retrievals, setRetrievals] = useState<RetrievalRequest[]>(INITIAL_RETRIEVALS);
  const [disputes, setDisputes] = useState<DisputeTicket[]>(INITIAL_DISPUTES);
  const [threads, setThreads] = useState<ProviderMessageThread[]>(INITIAL_THREADS);
  const [activities, setActivities] = useState<ActivityEvent[]>(INITIAL_ACTIVITIES);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (title: string, tone: ToastItem['tone'] = 'success') => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushActivity = useCallback(
    (
      title: string,
      detail: string,
      category: ActivityEvent['category'],
      targetNav: NavId,
      targetId?: string
    ) => {
      setActivities((prev) => [
        {
          id: `ACT-${Date.now()}`,
          title,
          detail,
          timestamp: 'Just now',
          category,
          targetNav,
          targetId,
        },
        ...prev,
      ]);
    },
    []
  );

  const handleNavigate = useCallback((nav: NavId, entityId?: string) => {
    setActiveNav(nav);
    setFocusedEntityId(entityId ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  /* ---- Domain Mutations ---- */
  const handleAddMerchant = (data: Omit<Merchant, 'id' | 'registrationDate'>) => {
    const newId = `MRC-${1050 + merchants.length}`;
    const created: Merchant = {
      ...data,
      id: newId,
      registrationDate: new Date().toISOString().slice(0, 10),
    };
    setMerchants((prev) => [created, ...prev]);
    pushActivity('New merchant registration', `${created.businessName} (${newId}) added`, 'merchant', 'merchants', newId);
    showToast(`${created.businessName} added to Merchants.`);
  };

  const handleUpdateMerchant = (updated: Merchant) => {
    setMerchants((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    showToast(`${updated.businessName} updated.`);
  };

  const handleUpdateProvider = (updated: Provider) => {
    setProviders((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    pushActivity(
      'Provider record updated',
      `${updated.businessName} — ${updated.verificationStatus} / ${updated.status}`,
      'provider',
      'providers',
      updated.id
    );
  };

  const handleAddSpace = (
    data: Omit<StorageSpace, 'id' | 'createdAt' | 'blockedDates' | 'bookedDates'>
  ) => {
    const newId = `SPC-${308 + spaces.length}`;
    const created: StorageSpace = {
      ...data,
      id: newId,
      createdAt: new Date().toISOString().slice(0, 10),
      blockedDates: [],
      bookedDates: [],
    };
    setSpaces((prev) => [created, ...prev]);
    pushActivity(
      'New storage space listed',
      `${created.name} (${created.origin}) — ${created.totalCapacitySqm} sqm`,
      'provider',
      'spaces',
      newId
    );
    showToast(`${created.name} added (${created.verification}).`);
  };

  const handleUpdateSpace = (updated: StorageSpace) => {
    setSpaces((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleUpdateRequest = (updated: StorageRequest) => {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleAssignMatch = (requestId: string, spaceId: string, mode: 'confirm' | 'await') => {
    const req = requests.find((r) => r.id === requestId);
    const sp = spaces.find((s) => s.id === spaceId);
    if (!req || !sp) return;

    if (mode === 'await') {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: 'Awaiting Provider', matchedSpaceId: spaceId, assignedProviderId: sp.providerId }
            : r
        )
      );
      pushActivity(
        'Provider confirmation requested',
        `Asked ${sp.name} to confirm ${req.requiredCapacitySqm} sqm for ${req.id}`,
        'request',
        'requests',
        req.id
      );
      showToast(`Confirmation request sent to provider for ${req.id}.`, 'info');
      return;
    }

    // Confirm match & create booking + invoice
    const ratio = Math.min(1, Math.max(0.35, req.requiredCapacitySqm / Math.max(1, sp.totalCapacitySqm)));
    const monthlyRate = Math.round(sp.pricePerMonth * ratio);
    const commission = Math.round((monthlyRate * settings.providerCommissionPct) / 100);
    const bookingId = `BKG-${3025 + bookings.length}`;
    const start = req.preferredStartDate;
    const endDateObj = new Date(start);
    endDateObj.setMonth(endDateObj.getMonth() + req.durationMonths);
    const end = Number.isNaN(endDateObj.getTime()) ? '2027-04-01' : endDateObj.toISOString().slice(0, 10);

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, status: 'Matched', matchedSpaceId: spaceId, assignedProviderId: sp.providerId }
          : r
      )
    );

    const remaining = Math.max(0, sp.availableCapacitySqm - req.requiredCapacitySqm);
    setSpaces((prev) =>
      prev.map((s) =>
        s.id === spaceId
          ? {
              ...s,
              availableCapacitySqm: remaining,
              availability: remaining === 0 ? 'Occupied' : 'Partially Occupied',
            }
          : s
      )
    );

    const newBooking: StorageBooking = {
      id: bookingId,
      requestId: req.id,
      merchantId: req.merchantId,
      providerId: sp.providerId,
      spaceId: sp.id,
      allocatedSqm: req.requiredCapacitySqm,
      startDate: start,
      endDate: end,
      monthlyRate,
      commissionAmount: commission,
      status: 'Confirmed',
      paymentStatus: 'Pending',
      checkInCode: `SM-${Math.floor(1000 + Math.random() * 8999)}-OK`,
    };
    setBookings((prev) => [newBooking, ...prev]);

    const newTxn: TransactionRecord = {
      id: `TXN-${8810 + transactions.length}`,
      bookingId,
      merchantId: req.merchantId,
      providerId: sp.providerId,
      date: new Date().toISOString().slice(0, 10),
      type: 'Booking Payment',
      grossAmount: monthlyRate,
      commission,
      netAmount: monthlyRate - commission,
      method: 'Bank Transfer',
      status: 'Pending',
    };
    setTransactions((prev) => [newTxn, ...prev]);

    pushActivity(
      'Booking confirmed via matching',
      `${req.id} paired with ${sp.name} (${bookingId})`,
      'booking',
      'bookings'
    );
    showToast(`Matched ${req.id} to ${sp.name} and created ${bookingId}.`);
  };

  const handleUpdateBookingStatus = (id: string, status: BookingStatus) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    showToast(`Booking ${id} marked ${status}.`, 'info');
  };

  const handleUpdateInventoryCondition = (id: string, condition: InventoryItem['condition']) => {
    setInventory((prev) => prev.map((i) => (i.id === id ? { ...i, condition } : i)));
    showToast(`Inspection condition updated to ${condition}.`, 'info');
  };

  const handleMarkTxnPaid = (id: string) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'Paid' } : t)));
    const target = transactions.find((t) => t.id === id);
    if (target) {
      setBookings((prev) =>
        prev.map((b) => (b.id === target.bookingId ? { ...b, paymentStatus: 'Paid' } : b))
      );
    }
    pushActivity('Payment reconciled', `${id} marked as paid`, 'payment', 'payments');
    showToast(`${id} marked as paid.`);
  };

  const handleSendMessage = (threadId: string, text: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unread: false,
              lastUpdated: 'Just now',
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now()}`,
                  sender: 'SpaciMore Ops',
                  text,
                  timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                },
              ],
            }
          : t
      )
    );
    showToast('Reply sent to provider (demo).');
  };

  const handleUpdateRetrievalStatus = (id: string, status: RetrievalStatus) => {
    setRetrievals((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    pushActivity('Retrieval status updated', `${id} moved to ${status}`, 'retrieval', 'retrievals');
    showToast(`${id} updated to ${status}.`, 'info');
  };

  const handleResolveDispute = (id: string, status: DisputeStatus, resolutionNote: string) => {
    setDisputes((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status, resolutionNote } : d))
    );
    showToast(`Dispute ${id} marked ${status}.`);
  };

  const handleSaveSettings = (next: PlatformSettings) => {
    const rateChanged = next.exchangeRateNgnPerUsd !== settings.exchangeRateNgnPerUsd;
    setGlobalNgnRate(next.exchangeRateNgnPerUsd);
    setSettings(next);
    showToast(
      rateChanged
        ? `Settings saved. Global rate updated to ${formatNgnExact(next.exchangeRateNgnPerUsd)} / $1 USD.`
        : 'Platform settings saved.'
    );
  };

  const sidebarBadges = useMemo<Partial<Record<NavId, number>>>(
    () => ({
      requests: requests.filter((r) => r.status === 'New' || r.status === 'Approved for Matching').length,
      matching: requests.filter((r) => r.status === 'Approved for Matching').length,
      communications: threads.filter((t) => t.unread).length,
      disputes: disputes.filter((d) => d.status !== 'Resolved').length,
    }),
    [requests, threads, disputes]
  );

  const renderContent = () => {
    switch (activeNav) {
      case 'dashboard':
        return (
          <DashboardOverview
            currency={settings.defaultCurrency}
            exchangeRateNgnPerUsd={settings.exchangeRateNgnPerUsd}
            merchants={merchants}
            providers={providers}
            spaces={spaces}
            requests={requests}
            bookings={bookings}
            transactions={transactions}
            retrievals={retrievals}
            activities={activities}
            onNavigate={handleNavigate}
          />
        );
      case 'tiers':
        return (
          <PricingPlansView
            tiers={STORAGE_PACKAGE_TIERS}
            exchangeRateNgnPerUsd={settings.exchangeRateNgnPerUsd}
            fixedServiceFeeNgn={settings.fixedServiceFeeNgn}
            onSelectTier={(tier) =>
              showToast(`${tier.name} selected in estimator.`, 'info')
            }
            onEditGlobalRate={() => handleNavigate('pricing')}
          />
        );
      case 'merchants':
        return (
          <MerchantsView
            currency={settings.defaultCurrency}
            merchants={merchants}
            requests={requests}
            bookings={bookings}
            inventory={inventory}
            transactions={transactions}
            initialSelectedId={focusedEntityId}
            onClearInitialSelected={() => setFocusedEntityId(null)}
            onUpdateMerchant={handleUpdateMerchant}
            onAddMerchant={handleAddMerchant}
            onNavigate={handleNavigate}
          />
        );
      case 'providers':
        return (
          <ProvidersView
            currency={settings.defaultCurrency}
            providers={providers}
            spaces={spaces}
            initialSelectedId={focusedEntityId}
            onClearInitialSelected={() => setFocusedEntityId(null)}
            onUpdateProvider={handleUpdateProvider}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case 'spaces':
        return (
          <SpacesView
            currency={settings.defaultCurrency}
            spaces={spaces}
            providers={providers}
            bookings={bookings}
            initialSelectedId={focusedEntityId}
            onClearInitialSelected={() => setFocusedEntityId(null)}
            onAddSpace={handleAddSpace}
            onUpdateSpace={handleUpdateSpace}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case 'requests':
        return (
          <RequestsView
            currency={settings.defaultCurrency}
            requests={requests}
            merchants={merchants}
            providers={providers}
            spaces={spaces}
            initialSelectedId={focusedEntityId}
            onClearInitialSelected={() => setFocusedEntityId(null)}
            onUpdateRequest={handleUpdateRequest}
            onNavigate={handleNavigate}
            onNotify={showToast}
          />
        );
      case 'matching':
        return (
          <SpaceMatchingView
            currency={settings.defaultCurrency}
            requests={requests}
            spaces={spaces}
            merchants={merchants}
            providers={providers}
            initialRequestId={focusedEntityId}
            onAssignMatch={handleAssignMatch}
          />
        );
      case 'bookings':
        return (
          <BookingsView
            currency={settings.defaultCurrency}
            bookings={bookings}
            merchants={merchants}
            providers={providers}
            spaces={spaces}
            onUpdateBookingStatus={handleUpdateBookingStatus}
          />
        );
      case 'inventory':
        return (
          <InventoryView
            inventory={inventory}
            merchants={merchants}
            spaces={spaces}
            onUpdateCondition={handleUpdateInventoryCondition}
          />
        );
      case 'payments':
        return (
          <PaymentsView
            currency={settings.defaultCurrency}
            transactions={transactions}
            merchants={merchants}
            providers={providers}
            onMarkPaid={handleMarkTxnPaid}
          />
        );
      case 'communications':
        return (
          <CommunicationsView
            threads={threads}
            providers={providers}
            onSendMessage={handleSendMessage}
          />
        );
      case 'retrievals':
        return (
          <RetrievalsView
            retrievals={retrievals}
            merchants={merchants}
            spaces={spaces}
            onUpdateStatus={handleUpdateRetrievalStatus}
          />
        );
      case 'disputes':
        return (
          <DisputesView
            disputes={disputes}
            merchants={merchants}
            providers={providers}
            onResolveDispute={handleResolveDispute}
          />
        );
      case 'analytics':
        return (
          <AnalyticsReportView
            currency={settings.defaultCurrency}
            spaces={spaces}
            bookings={bookings}
          />
        );
      case 'revenue':
        return (
          <RevenueReportView
            currency={settings.defaultCurrency}
            exchangeRateNgnPerUsd={settings.exchangeRateNgnPerUsd}
          />
        );
      case 'booking-reports':
        return <BookingReportView />;
      case 'provider-performance':
        return (
          <ProviderPerformanceView
            currency={settings.defaultCurrency}
            providers={providers}
          />
        );
      case 'settings':
        return <PlatformSettingsView settings={settings} onSave={handleSaveSettings} />;
      case 'pricing':
        return <PricingSettingsView settings={settings} onSave={handleSaveSettings} />;
      case 'notifications':
        return <NotificationsSettingsView settings={settings} onSave={handleSaveSettings} />;
      case 'support':
        return <SupportHelpView settings={settings} />;
    }
  };

  return (
    <div className="merchant-studio min-h-screen bg-[#F8F9FC] text-[#202020]">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(id) => handleNavigate(id)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        badges={sidebarBadges}
      />

      <div
        className={`min-h-screen flex flex-col transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[256px]'
        }`}
      >
        <TopBar
          activeNav={activeNav}
          onSelectNav={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          email={email}
          merchants={merchants}
          providers={providers}
          spaces={spaces}
          requests={requests}
          bookings={bookings}
          notifications={notifications}
          onMarkAllNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1480px] w-full mx-auto">
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-900" role="status">
            <strong>Preview data:</strong> this Merchant Studio interface currently uses sample records. Changes are temporary and do not update live Marketplace or Supabase data.
          </div>
          {renderContent()}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
