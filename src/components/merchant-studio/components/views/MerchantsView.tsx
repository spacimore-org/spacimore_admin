import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  ClipboardList,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  Store,
  UserCheck,
} from 'lucide-react';
import {
  CurrencyCode,
  InventoryItem,
  Merchant,
  MerchantStatus,
  NavId,
  StorageBooking,
  StorageRequest,
  TransactionRecord,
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

interface MerchantsViewProps {
  currency: CurrencyCode;
  merchants: Merchant[];
  requests: StorageRequest[];
  bookings: StorageBooking[];
  inventory: InventoryItem[];
  transactions: TransactionRecord[];
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onUpdateMerchant: (merchant: Merchant) => void;
  onAddMerchant: (merchant: Omit<Merchant, 'id' | 'registrationDate'>) => void;
  onNavigate: (nav: NavId, entityId?: string) => void;
}

export const MerchantsView: React.FC<MerchantsViewProps> = ({
  currency,
  merchants,
  requests,
  bookings,
  inventory,
  transactions,
  initialSelectedId,
  onClearInitialSelected,
  onUpdateMerchant,
  onAddMerchant,
  onNavigate,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [previousInitialSelectedId, setPreviousInitialSelectedId] = useState(initialSelectedId);

  if (initialSelectedId !== previousInitialSelectedId) {
    setPreviousInitialSelectedId(initialSelectedId);
    setSelectedId(initialSelectedId ?? null);
  }
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | MerchantStatus>('All');
  const [profileTab, setProfileTab] = useState<'overview' | 'requests' | 'bookings' | 'inventory' | 'payments'>('overview');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const selectedMerchant = useMemo(
    () => merchants.find((m) => m.id === (selectedId ?? initialSelectedId)) ?? null,
    [merchants, selectedId, initialSelectedId]
  );

  const [formState, setFormState] = useState({
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    category: 'Home & Kitchen',
    address: '',
    city: 'East London',
    notes: '',
    status: 'Active' as MerchantStatus,
  });

  const openEditModal = (m: Merchant) => {
    setFormState({
      businessName: m.businessName,
      contactPerson: m.contactPerson,
      email: m.email,
      phone: m.phone,
      category: m.category,
      address: m.address,
      city: m.city,
      notes: m.notes,
      status: m.status,
    });
    setEditModalOpen(true);
  };

  const openAddModal = () => {
    setFormState({
      businessName: '',
      contactPerson: '',
      email: '',
      phone: '',
      category: 'Home & Kitchen',
      address: '',
      city: 'East London',
      notes: '',
      status: 'Active',
    });
    setAddModalOpen(true);
  };

  const activeBookingsByMerchant = useMemo(() => {
    const map: Record<string, number> = {};
    bookings.forEach((b) => {
      if (b.status === 'In Storage' || b.status === 'Confirmed' || b.status === 'Retrieval Scheduled') {
        map[b.merchantId] = (map[b.merchantId] ?? 0) + 1;
      }
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return merchants.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.businessName.toLowerCase().includes(q) ||
        m.contactPerson.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [merchants, search, statusFilter]);

  const backToList = () => {
    setSelectedId(null);
    onClearInitialSelected?.();
  };

  if (selectedMerchant) {
    const mRequests = requests.filter((r) => r.merchantId === selectedMerchant.id);
    const mBookings = bookings.filter((b) => b.merchantId === selectedMerchant.id);
    const mInventory = inventory.filter((i) => i.merchantId === selectedMerchant.id);
    const mTxns = transactions.filter((t) => t.merchantId === selectedMerchant.id);

    return (
      <div>
        <button
          type="button"
          onClick={backToList}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#666675] hover:text-[#202020] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Merchants</span>
        </button>

        <div className="bg-white border border-[#EAEAF0] rounded-xl p-6 mb-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#777777] mb-1">
                <span className="font-mono">{selectedMerchant.id}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedMerchant.category}</span>
                <span aria-hidden="true">·</span>
                <span>Registered {formatDate(selectedMerchant.registrationDate)}</span>
              </div>
              <h1 className="font-display text-[22px] font-semibold text-[#202020]">
                {selectedMerchant.businessName}
              </h1>
              <div className="mt-2">
                <StatusLabel status={selectedMerchant.status} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => openEditModal(selectedMerchant)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Info</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateMerchant({
                    ...selectedMerchant,
                    status: selectedMerchant.status === 'Suspended' ? 'Active' : 'Suspended',
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg cursor-pointer ${
                  selectedMerchant.status === 'Suspended'
                    ? 'bg-[#16A36A] text-white hover:bg-[#128959]'
                    : 'bg-white border border-[#F3D1D1] text-[#E05252] hover:bg-[#FFF5F5]'
                }`}
              >
                {selectedMerchant.status === 'Suspended' ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Reactivate</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Suspend Account</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#F0F0F5] text-[13px]">
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Contact Person & Email</div>
                <div className="font-medium text-[#202020]">{selectedMerchant.contactPerson}</div>
                <div className="text-[#555562]">{selectedMerchant.email}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Phone Number</div>
                <div className="font-medium text-[#202020] tabular-nums">{selectedMerchant.phone}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Business Address</div>
                <div className="font-medium text-[#202020]">{selectedMerchant.address}</div>
                <div className="text-[#555562]">{selectedMerchant.city}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <SegmentedTabs
            active={profileTab}
            onChange={setProfileTab}
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'requests', label: 'Requests', count: mRequests.length },
              { id: 'bookings', label: 'Bookings', count: mBookings.length },
              { id: 'inventory', label: 'Stored Inventory', count: mInventory.length },
              { id: 'payments', label: 'Payments', count: mTxns.length },
            ]}
          />
        </div>

        {profileTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-5">
              <h2 className="font-display text-[15px] font-semibold text-[#202020] mb-3">
                Account Notes
              </h2>
              <p className="text-[13.5px] text-[#555562] leading-relaxed">
                {selectedMerchant.notes || 'No operational notes added yet.'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-[#F0F0F5]">
                <div>
                  <div className="text-[12px] text-[#777777]">Active Bookings</div>
                  <div className="font-display text-[20px] font-semibold text-[#202020] tabular-nums mt-0.5">
                    {activeBookingsByMerchant[selectedMerchant.id] ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[#777777]">Total Requests</div>
                  <div className="font-display text-[20px] font-semibold text-[#202020] tabular-nums mt-0.5">
                    {mRequests.length}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[#777777]">Stored Batches</div>
                  <div className="font-display text-[20px] font-semibold text-[#202020] tabular-nums mt-0.5">
                    {mInventory.length}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[#777777]">Total Paid</div>
                  <div className="font-display text-[20px] font-semibold text-[#202020] tabular-nums mt-0.5">
                    {formatMoney(
                      mTxns.filter((t) => t.status === 'Paid').reduce((s, t) => s + t.grossAmount, 0),
                      currency
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
              <h2 className="font-display text-[15px] font-semibold text-[#202020] mb-3">
                Quick Actions
              </h2>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onNavigate('requests')}
                  className="w-full text-left px-3.5 py-2.5 text-[13px] font-medium text-[#202020] bg-[#FAFBFD] hover:bg-[#F1EBFF] hover:text-[#8E60FF] border border-[#EAEAF0] rounded-lg transition-colors cursor-pointer"
                >
                  Review storage requests
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('matching')}
                  className="w-full text-left px-3.5 py-2.5 text-[13px] font-medium text-[#202020] bg-[#FAFBFD] hover:bg-[#F1EBFF] hover:text-[#8E60FF] border border-[#EAEAF0] rounded-lg transition-colors cursor-pointer"
                >
                  Match with a storage space
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory')}
                  className="w-full text-left px-3.5 py-2.5 text-[13px] font-medium text-[#202020] bg-[#FAFBFD] hover:bg-[#F1EBFF] hover:text-[#8E60FF] border border-[#EAEAF0] rounded-lg transition-colors cursor-pointer"
                >
                  Inspect stored products
                </button>
              </div>
            </div>
          </div>
        )}

        {profileTab === 'requests' && (
          <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
            {mRequests.length === 0 ? (
              <EmptyState
                title="No storage requests yet"
                description="This merchant has not submitted any temporary storage requests."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] text-[#777777]">
                      <th className="py-3 px-5 font-medium">Request ID</th>
                      <th className="py-3 px-4 font-medium">Product</th>
                      <th className="py-3 px-4 font-medium text-right">Capacity</th>
                      <th className="py-3 px-4 font-medium">Location</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                    {mRequests.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 px-5 font-mono text-[12.5px]">{r.id}</td>
                        <td className="py-3 px-4 font-medium text-[#202020]">{r.productName}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{r.requiredCapacitySqm} sqm</td>
                        <td className="py-3 px-4 text-[#555562]">{r.preferredLocation}</td>
                        <td className="py-3 px-4"><StatusLabel status={r.status} /></td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigate('requests', r.id)}
                            className="text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {profileTab === 'bookings' && (
          <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
            {mBookings.length === 0 ? (
              <EmptyState title="No bookings found" description="Confirmed bookings for this merchant will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] text-[#777777]">
                      <th className="py-3 px-5 font-medium">Booking ID</th>
                      <th className="py-3 px-4 font-medium">Dates</th>
                      <th className="py-3 px-4 font-medium text-right">Allocated</th>
                      <th className="py-3 px-4 font-medium text-right">Monthly Rate</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                    {mBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 px-5 font-mono text-[12.5px]">{b.id}</td>
                        <td className="py-3 px-4 text-[#555562] tabular-nums">
                          {formatDate(b.startDate)} – {formatDate(b.endDate)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">{b.allocatedSqm} sqm</td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium">
                          {formatMoney(b.monthlyRate, currency)}
                        </td>
                        <td className="py-3 px-4"><StatusLabel status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {profileTab === 'inventory' && (
          <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
            {mInventory.length === 0 ? (
              <EmptyState title="No inventory stored" description="Products checked into partner facilities will show here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] text-[#777777]">
                      <th className="py-3 px-5 font-medium">SKU</th>
                      <th className="py-3 px-4 font-medium">Product Name</th>
                      <th className="py-3 px-4 font-medium text-right">Qty</th>
                      <th className="py-3 px-4 font-medium">Zone</th>
                      <th className="py-3 px-4 font-medium">Condition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                    {mInventory.map((i) => (
                      <tr key={i.id}>
                        <td className="py-3 px-5 font-mono text-[12.5px]">{i.sku}</td>
                        <td className="py-3 px-4 font-medium text-[#202020]">{i.productName}</td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {i.quantity} {i.unit}
                        </td>
                        <td className="py-3 px-4 text-[#555562]">{i.zone}</td>
                        <td className="py-3 px-4"><StatusLabel status={i.condition} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {profileTab === 'payments' && (
          <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
            {mTxns.length === 0 ? (
              <EmptyState title="No payment records" description="Billing entries and invoices for this merchant will display here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] text-[#777777]">
                      <th className="py-3 px-5 font-medium">Txn ID</th>
                      <th className="py-3 px-4 font-medium">Date</th>
                      <th className="py-3 px-4 font-medium">Type</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                    {mTxns.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3 px-5 font-mono text-[12.5px]">{t.id}</td>
                        <td className="py-3 px-4 text-[#555562] tabular-nums">{formatDate(t.date)}</td>
                        <td className="py-3 px-4 text-[#555562]">{t.type}</td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium">
                          {formatMoney(t.grossAmount, currency)}
                        </td>
                        <td className="py-3 px-4"><StatusLabel status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <Modal
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title="Edit Merchant Information"
          subtitle={`Updating ${selectedMerchant.id}`}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateMerchant({ ...selectedMerchant, ...formState });
              setEditModalOpen(false);
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-[12.5px] font-medium text-[#444450]">
                Business Name
                <input
                  required
                  value={formState.businessName}
                  onChange={(e) => setFormState({ ...formState, businessName: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
              <label className="block text-[12.5px] font-medium text-[#444450]">
                Contact Person
                <input
                  required
                  value={formState.contactPerson}
                  onChange={(e) => setFormState({ ...formState, contactPerson: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
              <label className="block text-[12.5px] font-medium text-[#444450]">
                Email
                <input
                  required
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
              <label className="block text-[12.5px] font-medium text-[#444450]">
                Phone
                <input
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
              <label className="block text-[12.5px] font-medium text-[#444450]">
                Business Category
                <input
                  value={formState.category}
                  onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
              <label className="block text-[12.5px] font-medium text-[#444450]">
                City / Hub
                <input
                  value={formState.city}
                  onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
              </label>
            </div>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Business Address
              <input
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Operational Notes
              <textarea
                rows={3}
                value={formState.notes}
                onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 text-[13px] font-medium text-[#555562] hover:bg-[#F3F3F8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Merchant Management"
        description="Manage eCommerce businesses seeking temporary storage, inspect their history, and monitor account status."
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Add Merchant
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Total Registered Merchants"
          value={merchants.length}
          subtext="All marketplace businesses"
          icon={<Store className="w-4 h-4" />}
        />
        <MetricCard
          label="Active Merchants"
          value={merchants.filter((m) => m.status === 'Active').length}
          subtext="Approved for booking"
          icon={<UserCheck className="w-4 h-4" />}
        />
        <MetricCard
          label="With Active Bookings"
          value={Object.keys(activeBookingsByMerchant).length}
          subtext="Inventory currently stored"
          icon={<CalendarCheck2 className="w-4 h-4" />}
        />
        <MetricCard
          label="With Pending Requests"
          value={
            new Set(
              requests
                .filter((r) => r.status === 'New' || r.status === 'Under Review' || r.status === 'Approved for Matching')
                .map((r) => r.merchantId)
            ).size
          }
          subtext="Awaiting space assignment"
          icon={<ClipboardList className="w-4 h-4" />}
        />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            active={statusFilter}
            onChange={setStatusFilter}
            items={[
              { id: 'All', label: 'All', count: merchants.length },
              { id: 'Active', label: 'Active', count: merchants.filter((m) => m.status === 'Active').length },
              { id: 'Pending', label: 'Pending', count: merchants.filter((m) => m.status === 'Pending').length },
              { id: 'Suspended', label: 'Suspended', count: merchants.filter((m) => m.status === 'Suspended').length },
            ]}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search merchants..."
            className="w-full lg:w-72"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No merchants match your filters"
            description="Try clearing your search term or selecting a different status filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setStatusFilter('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[940px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">Merchant ID</th>
                  <th className="py-3 px-4">Business Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Active Bookings</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-[12.5px] text-[#555562] tabular-nums">
                      {m.id}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className="font-medium text-[#202020] hover:text-[#8E60FF] text-left cursor-pointer"
                      >
                        {m.businessName}
                      </button>
                      <div className="text-[11.5px] text-[#777777]">{m.city}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#202020]">{m.contactPerson}</div>
                      <div className="text-[11.5px] text-[#777777]">{m.email}</div>
                    </td>
                    <td className="py-3 px-4 text-[#555562]">{m.category}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#202020]">
                      {activeBookingsByMerchant[m.id] ?? 0}
                    </td>
                    <td className="py-3 px-4 text-[#777777] tabular-nums">
                      {formatDate(m.registrationDate)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={m.status} />
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className="text-[12.5px] font-medium text-[#8E60FF] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Register New Merchant"
        subtitle="Add a merchant account to the SpaciMore operations directory."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onAddMerchant(formState);
            setAddModalOpen(false);
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Business Name
              <input
                required
                value={formState.businessName}
                onChange={(e) => setFormState({ ...formState, businessName: e.target.value })}
                placeholder="e.g. Oakridge Goods Ltd"
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Contact Person
              <input
                required
                value={formState.contactPerson}
                onChange={(e) => setFormState({ ...formState, contactPerson: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Email Address
              <input
                required
                type="email"
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Phone Number
              <input
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Category
              <input
                value={formState.category}
                onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              City
              <input
                value={formState.city}
                onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
          </div>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Address
            <input
              value={formState.address}
              onChange={(e) => setFormState({ ...formState, address: e.target.value })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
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
              Create Merchant
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
