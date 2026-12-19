import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CalendarCheck2,
  CheckCircle2,
  CreditCard,
  Download,
  PackageCheck,
  Send,
} from 'lucide-react';
import {
  BookingStatus,
  CurrencyCode,
  DisputeStatus,
  DisputeTicket,
  InventoryItem,
  Merchant,
  Provider,
  ProviderMessageThread,
  RetrievalRequest,
  RetrievalStatus,
  StorageBooking,
  StorageSpace,
  TransactionRecord,
} from '../../types';
import { exportCsv, formatDate, formatMoney } from '../../utils/format';
import {
  EmptyState,
  MetricCard,
  Modal,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  StatusLabel,
} from '../ui/Primitives';

/* ==================== STORAGE BOOKINGS ==================== */
export const BookingsView: React.FC<{
  currency: CurrencyCode;
  bookings: StorageBooking[];
  merchants: Merchant[];
  providers: Provider[];
  spaces: StorageSpace[];
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
}> = ({ currency, bookings, merchants, providers, spaces, onUpdateBookingStatus }) => {
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [search, setSearch] = useState('');

  const mMap = useMemo(() => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])), [merchants]);
  const pMap = useMemo(() => Object.fromEntries(providers.map((p) => [p.id, p.businessName])), [providers]);
  const sMap = useMemo(() => Object.fromEntries(spaces.map((s) => [s.id, s.name])), [spaces]);

  const filtered = bookings.filter((b) => {
    if (filter !== 'All' && b.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.id.toLowerCase().includes(q) ||
      b.checkInCode.toLowerCase().includes(q) ||
      (mMap[b.merchantId] ?? '').toLowerCase().includes(q) ||
      (sMap[b.spaceId] ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Storage Bookings"
        description="Coordinate confirmed storage arrangements, check-in access codes, durations, and active occupancy."
        actions={
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'spacimore-bookings.csv',
                ['Booking ID', 'Merchant', 'Provider', 'Space', 'Sqm', 'Start', 'End', 'Monthly Rate (GBP)', 'Status'],
                bookings.map((b) => [
                  b.id,
                  mMap[b.merchantId] ?? b.merchantId,
                  pMap[b.providerId] ?? b.providerId,
                  sMap[b.spaceId] ?? b.spaceId,
                  b.allocatedSqm,
                  b.startDate,
                  b.endDate,
                  b.monthlyRate,
                  b.status,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard label="Total Bookings" value={bookings.length} subtext="All-time ledger" icon={<CalendarCheck2 className="w-4 h-4" />} />
        <MetricCard label="In Storage" value={bookings.filter((b) => b.status === 'In Storage').length} subtext="Active occupancy" icon={<Boxes className="w-4 h-4" />} />
        <MetricCard label="Confirmed" value={bookings.filter((b) => b.status === 'Confirmed').length} subtext="Awaiting check-in" icon={<CheckCircle2 className="w-4 h-4" />} />
        <MetricCard
          label="Monthly Recurring"
          value={formatMoney(
            bookings
              .filter((b) => b.status === 'In Storage' || b.status === 'Confirmed' || b.status === 'Retrieval Scheduled')
              .reduce((s, b) => s + b.monthlyRate, 0),
            currency,
            currency === 'NGN'
          )}
          subtext="Active contract value"
          icon={<CreditCard className="w-4 h-4" />}
        />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <SegmentedTabs
            active={filter}
            onChange={setFilter}
            items={[
              { id: 'All', label: 'All', count: bookings.length },
              { id: 'Confirmed', label: 'Confirmed' },
              { id: 'In Storage', label: 'In Storage' },
              { id: 'Retrieval Scheduled', label: 'Retrieval Scheduled' },
              { id: 'Completed', label: 'Completed' },
            ]}
          />
          <SearchInput value={search} onChange={setSearch} placeholder="Search booking ID, code, merchant..." className="w-full xl:w-72" />
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No bookings found" description="Try another status tab or search term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[980px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">Booking ID</th>
                  <th className="py-3 px-4">Merchant</th>
                  <th className="py-3 px-4">Storage Space</th>
                  <th className="py-3 px-4">Term</th>
                  <th className="py-3 px-4 text-right">Space</th>
                  <th className="py-3 px-4 text-right">Monthly Rate</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-mono text-[12.5px] font-medium text-[#202020]">{b.id}</div>
                      <div className="font-mono text-[11px] text-[#888896]">{b.checkInCode}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#202020]">{mMap[b.merchantId] ?? b.merchantId}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#202020]">{sMap[b.spaceId] ?? b.spaceId}</div>
                      <div className="text-[11.5px] text-[#777777]">{pMap[b.providerId] ?? b.providerId}</div>
                    </td>
                    <td className="py-3 px-4 text-[#555562] tabular-nums whitespace-nowrap">
                      {formatDate(b.startDate)} – {formatDate(b.endDate)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{b.allocatedSqm} sqm</td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                      {formatMoney(b.monthlyRate, currency)}
                    </td>
                    <td className="py-3 px-4"><StatusLabel status={b.paymentStatus} /></td>
                    <td className="py-3 px-4"><StatusLabel status={b.status} /></td>
                    <td className="py-3 px-5 text-right">
                      <select
                        value={b.status}
                        aria-label={`Change status for ${b.id}`}
                        onChange={(e) => onUpdateBookingStatus(b.id, e.target.value as BookingStatus)}
                        className="h-8 px-2 text-[12px] rounded-md border border-[#EAEAF0] bg-white outline-none focus:border-[#8E60FF]"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Storage">In Storage</option>
                        <option value="Pending Check-In">Pending Check-In</option>
                        <option value="Retrieval Scheduled">Retrieval Scheduled</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== INVENTORY MONITORING ==================== */
export const InventoryView: React.FC<{
  inventory: InventoryItem[];
  merchants: Merchant[];
  spaces: StorageSpace[];
  onUpdateCondition: (id: string, condition: InventoryItem['condition']) => void;
}> = ({ inventory, merchants, spaces, onUpdateCondition }) => {
  const [search, setSearch] = useState('');
  const [condFilter, setCondFilter] = useState<'All' | InventoryItem['condition']>('All');

  const mMap = useMemo(() => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])), [merchants]);
  const sMap = useMemo(() => Object.fromEntries(spaces.map((s) => [s.id, s.name])), [spaces]);

  const filtered = inventory.filter((i) => {
    if (condFilter !== 'All' && i.condition !== condFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      i.productName.toLowerCase().includes(q) ||
      i.sku.toLowerCase().includes(q) ||
      i.zone.toLowerCase().includes(q) ||
      (mMap[i.merchantId] ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Inventory Monitoring"
        description="Track merchant goods stored inside partner facilities, bay assignments, and inbound condition checks."
      />

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            active={condFilter}
            onChange={setCondFilter}
            items={[
              { id: 'All', label: 'All Stock', count: inventory.length },
              { id: 'Optimal', label: 'Optimal' },
              { id: 'Sealed', label: 'Sealed' },
              { id: 'Fragile', label: 'Fragile' },
              { id: 'Inspection Needed', label: 'Needs Inspection' },
            ]}
          />
          <SearchInput value={search} onChange={setSearch} placeholder="Search SKU, product, zone..." className="w-full lg:w-72" />
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No inventory items found" description="Try another condition filter or search term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[920px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">SKU</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Merchant</th>
                  <th className="py-3 px-4">Facility & Zone</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4">Received</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-5 text-right">Update Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-[12.5px] text-[#555562]">{item.sku}</td>
                    <td className="py-3 px-4 font-medium text-[#202020]">{item.productName}</td>
                    <td className="py-3 px-4 text-[#555562]">{mMap[item.merchantId] ?? item.merchantId}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#202020]">{sMap[item.spaceId] ?? item.spaceId}</div>
                      <div className="text-[11.5px] text-[#777777]">{item.zone}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#202020]">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-3 px-4 text-[#777777] tabular-nums">{formatDate(item.receivedDate)}</td>
                    <td className="py-3 px-4"><StatusLabel status={item.condition} /></td>
                    <td className="py-3 px-5 text-right">
                      <select
                        value={item.condition}
                        aria-label={`Update condition for ${item.sku}`}
                        onChange={(e) =>
                          onUpdateCondition(item.id, e.target.value as InventoryItem['condition'])
                        }
                        className="h-8 px-2 text-[12px] rounded-md border border-[#EAEAF0] bg-white outline-none focus:border-[#8E60FF]"
                      >
                        <option value="Optimal">Optimal</option>
                        <option value="Sealed">Sealed</option>
                        <option value="Fragile">Fragile</option>
                        <option value="Inspection Needed">Inspection Needed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== PAYMENTS & TRANSACTIONS ==================== */
export const PaymentsView: React.FC<{
  currency: CurrencyCode;
  transactions: TransactionRecord[];
  merchants: Merchant[];
  providers: Provider[];
  onMarkPaid: (id: string) => void;
}> = ({ currency, transactions, merchants, providers, onMarkPaid }) => {
  const [filter, setFilter] = useState<'All' | TransactionRecord['status']>('All');
  const [search, setSearch] = useState('');

  const mMap = useMemo(() => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])), [merchants]);
  const pMap = useMemo(() => Object.fromEntries(providers.map((p) => [p.id, p.businessName])), [providers]);

  const filtered = transactions.filter((t) => {
    if (filter !== 'All' && t.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.id.toLowerCase().includes(q) ||
      t.bookingId.toLowerCase().includes(q) ||
      (mMap[t.merchantId] ?? '').toLowerCase().includes(q) ||
      (pMap[t.providerId] ?? '').toLowerCase().includes(q)
    );
  });

  const collected = transactions.filter((t) => t.status === 'Paid' && t.type !== 'Provider Payout').reduce((s, t) => s + t.grossAmount, 0);
  const commissionEarned = transactions.filter((t) => t.status === 'Paid').reduce((s, t) => s + t.commission, 0);
  const pendingTotal = transactions.filter((t) => t.status === 'Pending' || t.status === 'Overdue').reduce((s, t) => s + t.grossAmount, 0);

  return (
    <div>
      <PageHeader
        title="Payments & Transactions"
        description="Track booking invoices, platform commissions, provider payouts, and reconciliation status (mock ledger)."
        actions={
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'spacimore-transactions.csv',
                ['Txn ID', 'Booking ID', 'Date', 'Type', 'Gross (GBP)', 'Commission (GBP)', 'Net (GBP)', 'Method', 'Status'],
                transactions.map((t) => [t.id, t.bookingId, t.date, t.type, t.grossAmount, t.commission, t.netAmount, t.method, t.status])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Ledger</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <MetricCard label="Collected (This Period)" value={formatMoney(collected, currency)} subtext="Paid merchant charges" icon={<CreditCard className="w-4 h-4" />} />
        <MetricCard label="Platform Commission" value={formatMoney(commissionEarned, currency)} subtext="Net marketplace fee" icon={<CheckCircle2 className="w-4 h-4" />} />
        <MetricCard label="Pending / Overdue" value={formatMoney(pendingTotal, currency)} subtext="Requires reconciliation" icon={<AlertTriangle className="w-4 h-4" />} />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            active={filter}
            onChange={setFilter}
            items={[
              { id: 'All', label: 'All', count: transactions.length },
              { id: 'Paid', label: 'Paid' },
              { id: 'Pending', label: 'Pending' },
              { id: 'Overdue', label: 'Overdue' },
              { id: 'Refunded', label: 'Refunded' },
            ]}
          />
          <SearchInput value={search} onChange={setSearch} placeholder="Search transaction or booking ID..." className="w-full lg:w-72" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[940px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Txn ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Merchant / Provider</th>
                <th className="py-3 px-4 text-right">Gross</th>
                <th className="py-3 px-4 text-right">Commission</th>
                <th className="py-3 px-4 text-right">Net</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-mono text-[12.5px] font-medium text-[#202020]">{t.id}</div>
                    <div className="font-mono text-[11px] text-[#888896]">{t.bookingId}</div>
                  </td>
                  <td className="py-3 px-4 text-[#777777] tabular-nums">{formatDate(t.date)}</td>
                  <td className="py-3 px-4 text-[#555562]">
                    <div>{t.type}</div>
                    <div className="text-[11.5px] text-[#888896]">{t.method}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-[#202020]">{mMap[t.merchantId] ?? t.merchantId}</div>
                    <div className="text-[11.5px] text-[#777777]">{pMap[t.providerId] ?? t.providerId}</div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                    {formatMoney(t.grossAmount, currency)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#777777]">
                    {formatMoney(t.commission, currency)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                    {formatMoney(t.netAmount, currency)}
                  </td>
                  <td className="py-3 px-4"><StatusLabel status={t.status} /></td>
                  <td className="py-3 px-5 text-right">
                    {t.status === 'Pending' || t.status === 'Overdue' ? (
                      <button
                        type="button"
                        onClick={() => onMarkPaid(t.id)}
                        className="text-[12.5px] font-medium text-[#8E60FF] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-[12px] text-[#9999A6]">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==================== PROVIDER COMMUNICATIONS ==================== */
export const CommunicationsView: React.FC<{
  threads: ProviderMessageThread[];
  providers: Provider[];
  onSendMessage: (threadId: string, text: string) => void;
}> = ({ threads, providers, onSendMessage }) => {
  const [selectedId, setSelectedId] = useState<string>(threads[0]?.id ?? '');
  const [draft, setDraft] = useState('');

  const pMap = useMemo(() => Object.fromEntries(providers.map((p) => [p.id, p])), [providers]);
  const active = threads.find((t) => t.id === selectedId) ?? threads[0];

  return (
    <div>
      <PageHeader
        title="Provider Communications"
        description="Coordinate capacity confirmations, verification follow-ups, and scheduled check-ins with storage providers."
      />

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#EAEAF0] divide-y divide-[#F1F1F6]">
          {threads.map((t) => {
            const p = pMap[t.providerId];
            const isSelected = t.id === active?.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#F5F1FF]' : 'hover:bg-[#FAFBFD]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11.5px] mb-1">
                  <span className="font-semibold text-[#202020] truncate">
                    {p?.businessName ?? t.providerId}
                  </span>
                  <span className="text-[#888896] shrink-0">{t.lastUpdated}</span>
                </div>
                <div className="text-[13px] font-medium text-[#444450] truncate">{t.subject}</div>
                <div className="text-[12px] text-[#777777] mt-0.5 line-clamp-1">
                  {t.messages[t.messages.length - 1]?.text}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col">
          {active && (
            <>
              <div className="px-5 py-4 border-b border-[#EAEAF0]">
                <div className="font-display text-[15.5px] font-semibold text-[#202020]">
                  {active.subject}
                </div>
                <div className="text-[12.5px] text-[#777777]">
                  {pMap[active.providerId]?.contactPerson} · {pMap[active.providerId]?.businessName}
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-[#FAFBFD]">
                {active.messages.map((m) => {
                  const isOps = m.sender === 'SpaciMore Ops';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isOps ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-4 py-2.5 text-[13px] leading-relaxed ${
                          isOps
                            ? 'bg-[#8E60FF] text-white'
                            : 'bg-white border border-[#EAEAF0] text-[#202020]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[11px] text-[#888896] mt-1">
                        {m.sender} · {m.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                className="p-4 border-t border-[#EAEAF0] flex items-center gap-2.5 bg-white"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  onSendMessage(active.id, draft.trim());
                  setDraft('');
                }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a reply to the provider..."
                  className="flex-1 h-10 px-3.5 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 h-10 px-4 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== RETRIEVAL REQUESTS ==================== */
export const RetrievalsView: React.FC<{
  retrievals: RetrievalRequest[];
  merchants: Merchant[];
  spaces: StorageSpace[];
  onUpdateStatus: (id: string, status: RetrievalStatus) => void;
}> = ({ retrievals, merchants, spaces, onUpdateStatus }) => {
  const mMap = useMemo(() => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])), [merchants]);
  const sMap = useMemo(() => Object.fromEntries(spaces.map((s) => [s.id, s.name])), [spaces]);

  return (
    <div>
      <PageHeader
        title="Retrieval Requests"
        description="Coordinate partial or full stock withdrawals, courier dock slots, and release sign-offs."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard label="Total Retrievals" value={retrievals.length} subtext="Current queue" icon={<PackageCheck className="w-4 h-4" />} />
        <MetricCard label="Requested" value={retrievals.filter((r) => r.status === 'Requested').length} subtext="Needs slot confirmation" icon={<PackageCheck className="w-4 h-4" />} />
        <MetricCard label="Scheduled / Active" value={retrievals.filter((r) => r.status === 'Scheduled' || r.status === 'In Progress').length} subtext="Dock assigned" icon={<CalendarCheck2 className="w-4 h-4" />} />
        <MetricCard label="Released" value={retrievals.filter((r) => r.status === 'Released').length} subtext="Completed exits" icon={<CheckCircle2 className="w-4 h-4" />} />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[920px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Retrieval ID</th>
                <th className="py-3 px-4">Merchant</th>
                <th className="py-3 px-4">Items & Qty</th>
                <th className="py-3 px-4">Facility</th>
                <th className="py-3 px-4">Pickup Window</th>
                <th className="py-3 px-4">Courier Mode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {retrievals.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                  <td className="py-3 px-5 font-mono text-[12.5px]">{r.id}</td>
                  <td className="py-3 px-4 font-medium text-[#202020]">{mMap[r.merchantId] ?? r.merchantId}</td>
                  <td className="py-3 px-4">
                    <div className="text-[#202020]">{r.itemsSummary}</div>
                    <div className="text-[11.5px] text-[#777777] tabular-nums">{r.quantity} units</div>
                  </td>
                  <td className="py-3 px-4 text-[#555562]">{sMap[r.spaceId] ?? r.spaceId}</td>
                  <td className="py-3 px-4 text-[#555562] tabular-nums whitespace-nowrap">{r.scheduledSlot}</td>
                  <td className="py-3 px-4 text-[#555562]">{r.pickupType}</td>
                  <td className="py-3 px-4"><StatusLabel status={r.status} /></td>
                  <td className="py-3 px-5 text-right">
                    <select
                      value={r.status}
                      aria-label={`Update retrieval status ${r.id}`}
                      onChange={(e) => onUpdateStatus(r.id, e.target.value as RetrievalStatus)}
                      className="h-8 px-2 text-[12px] rounded-md border border-[#EAEAF0] bg-white outline-none focus:border-[#8E60FF]"
                    >
                      <option value="Requested">Requested</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Released">Released</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==================== COMPLAINTS & DISPUTES ==================== */
export const DisputesView: React.FC<{
  disputes: DisputeTicket[];
  merchants: Merchant[];
  providers: Provider[];
  onResolveDispute: (id: string, status: DisputeStatus, note: string) => void;
}> = ({ disputes, merchants, providers, onResolveDispute }) => {
  const [selected, setSelected] = useState<DisputeTicket | null>(null);
  const [note, setNote] = useState('');

  const mMap = useMemo(() => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])), [merchants]);
  const pMap = useMemo(() => Object.fromEntries(providers.map((p) => [p.id, p.businessName])), [providers]);

  return (
    <div>
      <PageHeader
        title="Complaints & Disputes"
        description="Investigate damage claims, dock delays, and billing discrepancies between merchants and providers."
      />

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Ticket ID</th>
                <th className="py-3 px-4">Subject & Category</th>
                <th className="py-3 px-4">Parties</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Opened</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {disputes.map((d) => (
                <tr key={d.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                  <td className="py-3 px-5 font-mono text-[12.5px]">{d.id}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#202020]">{d.subject}</div>
                    <div className="text-[11.5px] text-[#777777]">{d.category} · {d.bookingId}</div>
                  </td>
                  <td className="py-3 px-4 text-[12.5px]">
                    <div className="text-[#202020]">{mMap[d.merchantId] ?? d.merchantId}</div>
                    <div className="text-[#777777]">{pMap[d.providerId] ?? d.providerId}</div>
                  </td>
                  <td className="py-3 px-4"><StatusLabel status={d.priority} /></td>
                  <td className="py-3 px-4 text-[#777777] tabular-nums">{formatDate(d.openedAt)}</td>
                  <td className="py-3 px-4"><StatusLabel status={d.status} /></td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(d);
                        setNote(d.resolutionNote ?? '');
                      }}
                      className="text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                    >
                      {d.status === 'Resolved' ? 'Details' : 'Manage'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subject ?? 'Dispute Details'}
        subtitle={selected ? `${selected.id} · ${selected.category} · ${selected.bookingId}` : ''}
        maxWidth="max-w-lg"
      >
        {selected && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onResolveDispute(selected.id, 'Resolved', note || 'Resolved by SpaciMore operations team.');
              setSelected(null);
            }}
          >
            <p className="text-[13.5px] text-[#555562] bg-[#FAFBFD] border border-[#EAEAF0] rounded-lg p-3.5">
              {selected.description}
            </p>
            <label className="block text-[12.5px] font-medium text-[#444450]">
              Resolution Note
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Summarize mediation outcome, credits, or follow-up actions..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onResolveDispute(selected.id, 'Investigating', note);
                  setSelected(null);
                }}
                className="px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] rounded-lg cursor-pointer"
              >
                Mark Investigating
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-[13px] font-medium text-white bg-[#16A36A] hover:bg-[#128959] rounded-lg cursor-pointer"
              >
                Mark Resolved
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
