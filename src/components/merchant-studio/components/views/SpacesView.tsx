import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Shield,
  Warehouse,
  XCircle,
} from 'lucide-react';
import { IMAGES } from '../../data/mockData';
import {
  CurrencyCode,
  ListingOrigin,
  NavId,
  Provider,
  SpaceAvailability,
  StorageBooking,
  StorageCategory,
  StorageSpace,
} from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import {
  EmptyState,
  MetricCard,
  Modal,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  StatusLabel,
} from '../ui/Primitives';

const STORAGE_CATEGORIES: StorageCategory[] = [
  'Room Storage',
  'Shop Storage',
  'Commercial Store',
  'Small Warehouse',
  'Medium Warehouse',
  'Large Warehouse',
  'Other Storage Facilities',
];

const CATEGORY_PHOTOS: Record<StorageCategory, string> = {
  'Room Storage': IMAGES.roomStorage,
  'Shop Storage': IMAGES.shopStorage,
  'Commercial Store': IMAGES.shopStorage,
  'Small Warehouse': IMAGES.warehouseMedium,
  'Medium Warehouse': IMAGES.warehouseMedium,
  'Large Warehouse': IMAGES.largeHub,
  'Other Storage Facilities': IMAGES.roomStorage,
};

interface SpacesViewProps {
  currency: CurrencyCode;
  spaces: StorageSpace[];
  providers: Provider[];
  bookings: StorageBooking[];
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onAddSpace: (space: Omit<StorageSpace, 'id' | 'createdAt' | 'blockedDates' | 'bookedDates'>) => void;
  onUpdateSpace: (space: StorageSpace) => void;
  onNavigate: (nav: NavId, entityId?: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const SpacesView: React.FC<SpacesViewProps> = ({
  currency,
  spaces,
  providers,
  bookings,
  initialSelectedId,
  onClearInitialSelected,
  onAddSpace,
  onUpdateSpace,
  onNavigate,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId && initialSelectedId !== 'add' ? initialSelectedId : null
  );
  const [addModalOpen, setAddModalOpen] = useState(initialSelectedId === 'add');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | StorageCategory>('All');
  const [statusTab, setStatusTab] = useState<'All' | 'Available' | 'Occupied' | 'Pending' | 'Unavailable'>('All');
  const [previousInitialSelectedId, setPreviousInitialSelectedId] = useState(initialSelectedId);

  if (initialSelectedId !== previousInitialSelectedId) {
    setPreviousInitialSelectedId(initialSelectedId);
    if (initialSelectedId === 'add') {
      setSelectedId(null);
      setAddModalOpen(true);
    } else if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    } else {
      setSelectedId(null);
    }
  }

  const [newSpace, setNewSpace] = useState({
    name: '',
    providerId: providers[0]?.id ?? 'PRV-201',
    category: 'Medium Warehouse' as StorageCategory,
    location: 'East London',
    fullAddress: '',
    description: '',
    totalCapacitySqm: 120,
    availableCapacitySqm: 120,
    dimensions: '15m × 8m × 4.5m height',
    pricePerMonth: 980,
    pricePerPalletWeek: 15,
    origin: 'Admin Added' as ListingOrigin,
    accessibility: 'Mon–Sat 07:00–20:00 van & lorry access',
    conditionsText: 'Dry Ambient, Ground Level Loading, CCTV Monitored',
    securityText: '24/7 CCTV, Keypad Entry, Perimeter Alarm',
  });

  const providerMap = useMemo(
    () => Object.fromEntries(providers.map((p) => [p.id, p])),
    [providers]
  );

  const selectedSpace = useMemo(
    () => spaces.find((s) => s.id === selectedId) ?? null,
    [spaces, selectedId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spaces.filter((s) => {
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (statusTab === 'Available' && s.availability !== 'Available') return false;
      if (statusTab === 'Occupied' && s.availability !== 'Occupied' && s.availability !== 'Partially Occupied') return false;
      if (statusTab === 'Pending' && s.verification !== 'Pending Approval') return false;
      if (statusTab === 'Unavailable' && s.availability !== 'Unavailable') return false;
      if (!q) return true;
      const pName = providerMap[s.providerId]?.businessName ?? '';
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        pName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [spaces, search, categoryFilter, statusTab, providerMap]);

  const handleCloseDetail = () => {
    setSelectedId(null);
    onClearInitialSelected?.();
  };

  if (selectedSpace) {
    const provider = providerMap[selectedSpace.providerId];
    const spaceBookings = bookings.filter((b) => b.spaceId === selectedSpace.id);
    const occupiedSqm = Math.max(0, selectedSpace.totalCapacitySqm - selectedSpace.availableCapacitySqm);
    const occupancyPct = Math.round((occupiedSqm / Math.max(1, selectedSpace.totalCapacitySqm)) * 100);

    return (
      <div>
        <button
          type="button"
          onClick={handleCloseDetail}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#666675] hover:text-[#202020] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storage Spaces</span>
        </button>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">
          {/* Written Facility Overview (no images) */}
          <div className="xl:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#777777] mb-1.5">
                <span className="font-mono">{selectedSpace.id}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedSpace.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedSpace.origin}</span>
              </div>
              <h1 className="font-display text-[22px] font-semibold text-[#202020] leading-snug">
                {selectedSpace.name}
              </h1>
              <div className="flex items-center gap-1.5 text-[13px] text-[#555562] mt-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#888896] shrink-0" />
                <span>{selectedSpace.fullAddress || selectedSpace.location}</span>
              </div>
              <p className="text-[13.5px] text-[#555562] leading-relaxed mt-4">
                {selectedSpace.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#F0F0F5] text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#888896]">Dimensions</div>
                <div className="font-medium text-[#202020] mt-0.5">{selectedSpace.dimensions}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#888896]">Accessibility</div>
                <div className="font-medium text-[#202020] mt-0.5">{selectedSpace.accessibility}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#888896]">Provider</div>
                <div className="font-medium text-[#202020] mt-0.5">
                  {provider?.businessName ?? selectedSpace.providerId}
                </div>
              </div>
            </div>
          </div>

          {/* Summary & Actions */}
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col">
            <div className="text-[12px] font-medium text-[#777777] mb-2">Listing Status &amp; Rates</div>
            <div className="flex flex-wrap items-center gap-4 pb-3 border-b border-[#F0F0F5]">
              <StatusLabel status={selectedSpace.availability} />
              <StatusLabel status={selectedSpace.verification} />
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 p-3.5 rounded-lg bg-[#FAFBFD] border border-[#F0F0F5]">
              <div>
                <div className="text-[11.5px] text-[#777777]">Monthly Rate</div>
                <div className="font-display text-[19px] font-semibold text-[#202020] tabular-nums">
                  {formatMoney(selectedSpace.pricePerMonth, currency)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#777777]">Pallet / Week</div>
                <div className="font-display text-[19px] font-semibold text-[#202020] tabular-nums">
                  {formatMoney(selectedSpace.pricePerPalletWeek, currency)}
                </div>
              </div>
            </div>

            {/* Occupancy Progress */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                <span className="font-medium text-[#202020]">Current Occupancy</span>
                <span className="tabular-nums text-[#555562]">
                  {occupiedSqm} / {selectedSpace.totalCapacitySqm} sqm ({occupancyPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EFEFF5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#8E60FF] transition-all"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
              <div className="text-[12px] text-[#777777] mt-1 tabular-nums">
                {selectedSpace.availableCapacitySqm} sqm currently available
              </div>
            </div>

            <div className="mt-auto pt-5 flex flex-col gap-2">
              {selectedSpace.verification === 'Pending Approval' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSpace({ ...selectedSpace, verification: 'Approved' });
                      onNotify(`${selectedSpace.name} approved and live on marketplace.`, 'success');
                    }}
                    className="py-2 text-[13px] font-medium text-white bg-[#16A36A] hover:bg-[#128959] rounded-lg cursor-pointer"
                  >
                    Approve Listing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSpace({ ...selectedSpace, verification: 'Rejected', availability: 'Unavailable' });
                      onNotify(`${selectedSpace.name} rejected.`, 'warning');
                    }}
                    className="py-2 text-[13px] font-medium text-[#E05252] bg-white border border-[#F3D1D1] hover:bg-[#FFF5F5] rounded-lg cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const nextAvail: SpaceAvailability =
                    selectedSpace.availability === 'Unavailable' ? 'Available' : 'Unavailable';
                  onUpdateSpace({ ...selectedSpace, availability: nextAvail });
                  onNotify(`${selectedSpace.name} marked as ${nextAvail}.`, 'info');
                }}
                className="w-full py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
              >
                {selectedSpace.availability === 'Unavailable'
                  ? 'Mark as Available'
                  : 'Mark as Unavailable'}
              </button>
              {provider && (
                <button
                  type="button"
                  onClick={() => onNavigate('providers', provider.id)}
                  className="w-full py-2 text-[13px] font-medium text-[#8E60FF] bg-[#F1EBFF] hover:bg-[#E7DCFF] rounded-lg cursor-pointer"
                >
                  View Provider: {provider.businessName}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Details Grid + Availability Calendar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-5 space-y-5">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1.5">
                Facility Description
              </h2>
              <p className="text-[13.5px] text-[#555562] leading-relaxed">
                {selectedSpace.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#F0F0F5]">
              <div>
                <div className="text-[12px] font-medium text-[#777777] mb-1">Dimensions</div>
                <div className="text-[13.5px] font-medium text-[#202020]">{selectedSpace.dimensions}</div>
              </div>
              <div>
                <div className="text-[12px] font-medium text-[#777777] mb-1">Accessibility</div>
                <div className="text-[13.5px] font-medium text-[#202020]">{selectedSpace.accessibility}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#F0F0F5]">
              <div>
                <h3 className="text-[13px] font-semibold text-[#202020] mb-2">Storage Conditions</h3>
                <ul className="space-y-1.5 text-[13px] text-[#555562]">
                  {selectedSpace.conditions.map((c) => (
                    <li key={c} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A] shrink-0" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[13px] font-semibold text-[#202020] mb-2">Security Features</h3>
                <ul className="space-y-1.5 text-[13px] text-[#555562]">
                  {selectedSpace.securityFeatures.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-[#8E60FF] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0F0F5]">
              <h3 className="text-[14px] font-semibold text-[#202020] mb-3">Booking History</h3>
              {spaceBookings.length === 0 ? (
                <p className="text-[13px] text-[#777777]">No bookings recorded for this unit yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px] min-w-[520px]">
                    <thead>
                      <tr className="border-b border-[#EAEAF0] text-[12px] text-[#777777]">
                        <th className="py-2 pr-3 font-medium">Booking ID</th>
                        <th className="py-2 px-3 font-medium">Dates</th>
                        <th className="py-2 px-3 font-medium text-right">Allocated</th>
                        <th className="py-2 px-3 font-medium text-right">Monthly Rate</th>
                        <th className="py-2 pl-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F1F6]">
                      {spaceBookings.map((b) => (
                        <tr key={b.id}>
                          <td className="py-2.5 pr-3 font-mono text-[12.5px]">{b.id}</td>
                          <td className="py-2.5 px-3 text-[#555562] tabular-nums">
                            {formatDate(b.startDate)} – {formatDate(b.endDate)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{b.allocatedSqm} sqm</td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-medium">
                            {formatMoney(b.monthlyRate, currency)}
                          </td>
                          <td className="py-2.5 pl-3"><StatusLabel status={b.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Availability Calendar */}
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <CalendarDays className="w-4 h-4 text-[#8E60FF]" />
              <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
                December Availability
              </h2>
            </div>
            <p className="text-[12.5px] text-[#777777] mb-4">Scheduled booking & maintenance dates</p>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[#888896] mb-1.5">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              <div />
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                const isBlocked = selectedSpace.blockedDates.includes(day);
                const isBooked = selectedSpace.bookedDates.includes(day);
                return (
                  <div
                    key={day}
                    className={`h-8 rounded-md flex items-center justify-center text-[12px] font-medium tabular-nums ${
                      isBlocked
                        ? 'bg-[#FCEAEA] text-[#E05252]'
                        : isBooked
                        ? 'bg-[#F1EBFF] text-[#6B42D6]'
                        : 'bg-[#F4FAF7] text-[#16A36A]'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#F0F0F5] flex flex-wrap gap-4 text-[11.5px] text-[#666675]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D8F3E5]" /> Open
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E5DAFF]" /> Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F8D0D0]" /> Blocked
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Storage Spaces"
        description="Full visibility across provider-submitted and administrator-added rooms, shops, commercial stores, and warehouses."
        actions={
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Storage Space</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <MetricCard
          label="Total Listed Spaces"
          value={spaces.length}
          subtext="All categories"
          icon={<Warehouse className="w-4 h-4" />}
        />
        <MetricCard
          label="Available Spaces"
          value={spaces.filter((s) => s.availability === 'Available').length}
          subtext="Ready for matching"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <MetricCard
          label="Occupied / Partial"
          value={spaces.filter((s) => s.availability === 'Occupied' || s.availability === 'Partially Occupied').length}
          subtext="Hosting merchant stock"
          icon={<LayoutGrid className="w-4 h-4" />}
        />
        <MetricCard
          label="Pending Approval"
          value={spaces.filter((s) => s.verification === 'Pending Approval').length}
          subtext="Needs verification"
          icon={<Clock className="w-4 h-4" />}
        />
        <MetricCard
          label="Unavailable Spaces"
          value={spaces.filter((s) => s.availability === 'Unavailable').length}
          subtext="Maintenance / paused"
          icon={<XCircle className="w-4 h-4" />}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#EAEAF0] rounded-xl p-4 mb-5 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            active={statusTab}
            onChange={setStatusTab}
            items={[
              { id: 'All', label: 'All Spaces', count: spaces.length },
              { id: 'Available', label: 'Available' },
              { id: 'Occupied', label: 'Occupied' },
              { id: 'Pending', label: 'Pending Approval', count: spaces.filter((s) => s.verification === 'Pending Approval').length },
              { id: 'Unavailable', label: 'Unavailable' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | StorageCategory)}
              aria-label="Filter by storage category"
              className="h-9 min-w-0 flex-1 px-3 text-[13px] bg-white border border-[#EAEAF0] rounded-lg text-[#202020] outline-none focus:border-[#8E60FF]"
            >
              <option value="All">All Categories</option>
              {STORAGE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <div className="flex items-center p-0.5 bg-[#F0F1F6] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Card view"
                className={`w-8 h-8 rounded-md flex items-center justify-center cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-[#8E60FF] shadow-xs' : 'text-[#777777]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`w-8 h-8 rounded-md flex items-center justify-center cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-[#8E60FF] shadow-xs' : 'text-[#777777]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by space name, ID, location, provider, or category..."
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
          <EmptyState
            title="No storage spaces match your filter"
            description="Try adjusting the category filter or clearing your search."
            actionLabel="Reset Filters"
            onAction={() => {
              setCategoryFilter('All');
              setStatusTab('All');
              setSearch('');
            }}
          />
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((sp) => {
            const p = providerMap[sp.providerId];
            return (
              <div
                key={sp.id}
                className="bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col hover:border-[#C7B2FF] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#777777] mb-1.5">
                  <span className="truncate">{sp.category} · {sp.location}</span>
                  <span className="font-mono shrink-0">{sp.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(sp.id)}
                  className="text-left font-display text-[15.5px] font-semibold text-[#202020] hover:text-[#8E60FF] line-clamp-1 cursor-pointer"
                >
                  {sp.name}
                </button>
                <div className="text-[12.5px] text-[#666675] mt-0.5 truncate">
                  {p?.businessName ?? sp.providerId} · {sp.origin}
                </div>

                <p className="text-[12.5px] text-[#555562] mt-3 line-clamp-2 leading-relaxed">
                  {sp.description}
                </p>

                <div className="mt-3 pt-3 border-t border-[#F1F1F6] space-y-1 text-[12px] text-[#666675]">
                  <div>
                    <span className="text-[#888896]">Dimensions:</span> {sp.dimensions}
                  </div>
                  <div className="truncate">
                    <span className="text-[#888896]">Conditions:</span> {sp.conditions.join(', ')}
                  </div>
                  <div className="truncate">
                    <span className="text-[#888896]">Security:</span> {sp.securityFeatures.join(', ')}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-[#F1F1F6] text-[12.5px]">
                  <div>
                    <div className="text-[#888896] text-[11.5px]">Available</div>
                    <div className="font-semibold text-[#202020] tabular-nums">
                      {sp.availableCapacitySqm} / {sp.totalCapacitySqm} sqm
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#888896] text-[11.5px]">Rate / month</div>
                    <div className="font-semibold text-[#202020] tabular-nums">
                      {formatMoney(sp.pricePerMonth, currency)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3 pt-3 border-t border-[#F1F1F6]">
                  <StatusLabel status={sp.verification === 'Pending Approval' ? sp.verification : sp.availability} />
                  <button
                    type="button"
                    onClick={() => setSelectedId(sp.id)}
                    className="text-left text-[12.5px] font-medium text-[#8E60FF] hover:underline sm:whitespace-nowrap cursor-pointer"
                  >
                    View Written Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[1000px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">Space ID</th>
                  <th className="py-3 px-4">Storage Space</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Available / Total</th>
                  <th className="py-3 px-4 text-right">Price / Mo</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((sp) => (
                  <tr key={sp.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-[12.5px] text-[#555562]">{sp.id}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedId(sp.id)}
                        className="font-medium text-[#202020] hover:text-[#8E60FF] text-left cursor-pointer"
                      >
                        {sp.name}
                      </button>
                      <div className="text-[11.5px] text-[#777777]">{sp.origin}</div>
                    </td>
                    <td className="py-3 px-4 text-[#555562]">
                      {providerMap[sp.providerId]?.businessName ?? sp.providerId}
                    </td>
                    <td className="py-3 px-4 text-[#555562]">{sp.category}</td>
                    <td className="py-3 px-4 text-[#555562]">{sp.location}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#202020]">
                      {sp.availableCapacitySqm} / {sp.totalCapacitySqm} sqm
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                      {formatMoney(sp.pricePerMonth, currency)}
                    </td>
                    <td className="py-3 px-4"><StatusLabel status={sp.availability} /></td>
                    <td className="py-3 px-4"><StatusLabel status={sp.verification} /></td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(sp.id)}
                        className="text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add New Storage Space Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Storage Space"
        subtitle="Support both provider-submitted listings and administrator-added spaces on behalf of partners."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onAddSpace({
              name: newSpace.name,
              providerId: newSpace.providerId,
              category: newSpace.category,
              location: newSpace.location,
              fullAddress: newSpace.fullAddress || `${newSpace.location} Commercial Zone`,
              description:
                newSpace.description ||
                `${newSpace.category} space available for temporary eCommerce inventory storage.`,
              totalCapacitySqm: Number(newSpace.totalCapacitySqm),
              availableCapacitySqm: Number(newSpace.availableCapacitySqm),
              dimensions: newSpace.dimensions,
              pricePerMonth: Number(newSpace.pricePerMonth),
              pricePerPalletWeek: Number(newSpace.pricePerPalletWeek),
              availability: 'Available',
              verification: newSpace.origin === 'Admin Added' ? 'Approved' : 'Pending Approval',
              origin: newSpace.origin,
              conditions: newSpace.conditionsText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              securityFeatures: newSpace.securityText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              accessibility: newSpace.accessibility,
              photos: [CATEGORY_PHOTOS[newSpace.category], IMAGES.productInventory],
            });
            setAddModalOpen(false);
            setNewSpace({ ...newSpace, name: '', fullAddress: '', description: '' });
          }}
        >
          <div>
            <div className="text-[12.5px] font-medium text-[#444450] mb-1.5">Listing Method</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['Admin Added', 'Provider Submitted'] as ListingOrigin[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setNewSpace({ ...newSpace, origin: method })}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    newSpace.origin === method
                      ? 'border-[#8E60FF] bg-[#F1EBFF]/60'
                      : 'border-[#EAEAF0] hover:border-[#D0D0DF]'
                  }`}
                >
                  <div className="text-[13px] font-semibold text-[#202020]">
                    {method === 'Admin Added' ? 'Admin Added on Behalf' : 'Provider Submitted'}
                  </div>
                  <div className="text-[11.5px] text-[#777777] mt-0.5">
                    {method === 'Admin Added'
                      ? 'Immediately approved and ready for space matching'
                      : 'Enters queue as Pending Approval for verification'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Storage Space Name
              <input
                required
                value={newSpace.name}
                onChange={(e) => setNewSpace({ ...newSpace, name: e.target.value })}
                placeholder="e.g. Greenwich Bay A1"
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Provider
              <select
                value={newSpace.providerId}
                onChange={(e) => setNewSpace({ ...newSpace, providerId: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>{p.businessName} ({p.city})</option>
                ))}
              </select>
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Category
              <select
                value={newSpace.category}
                onChange={(e) => setNewSpace({ ...newSpace, category: e.target.value as StorageCategory })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              >
                {STORAGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Location Hub
              <input
                required
                value={newSpace.location}
                onChange={(e) => setNewSpace({ ...newSpace, location: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Total Capacity (sqm)
              <input
                type="number"
                min={10}
                required
                value={newSpace.totalCapacitySqm}
                onChange={(e) =>
                  setNewSpace({
                    ...newSpace,
                    totalCapacitySqm: Number(e.target.value),
                    availableCapacitySqm: Number(e.target.value),
                  })
                }
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Monthly Rate (USD base)
              <input
                type="number"
                min={5}
                required
                value={newSpace.pricePerMonth}
                onChange={(e) => setNewSpace({ ...newSpace, pricePerMonth: Number(e.target.value) })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
              />
            </label>
          </div>

          <label className="block text-[12.5px] font-medium text-[#444450]">
            Full Address
            <input
              value={newSpace.fullAddress}
              onChange={(e) => setNewSpace({ ...newSpace, fullAddress: e.target.value })}
              placeholder="Street, estate, postcode"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Description
            <textarea
              rows={2}
              value={newSpace.description}
              onChange={(e) => setNewSpace({ ...newSpace, description: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#555562] hover:bg-[#F3F3F8] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
            >
              Save Storage Space
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
