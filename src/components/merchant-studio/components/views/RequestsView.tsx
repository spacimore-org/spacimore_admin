import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  GitCompareArrows,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  XCircle,
} from 'lucide-react';
import {
  CurrencyCode,
  Merchant,
  NavId,
  Provider,
  RequestStatus,
  StorageRequest,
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

interface RequestsViewProps {
  currency: CurrencyCode;
  requests: StorageRequest[];
  merchants: Merchant[];
  providers: Provider[];
  spaces: StorageSpace[];
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onUpdateRequest: (req: StorageRequest) => void;
  onNavigate: (nav: NavId, entityId?: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  currency,
  requests,
  merchants,
  providers,
  spaces,
  initialSelectedId,
  onClearInitialSelected,
  onUpdateRequest,
  onNavigate,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [previousInitialSelectedId, setPreviousInitialSelectedId] = useState(initialSelectedId);

  if (initialSelectedId !== previousInitialSelectedId) {
    setPreviousInitialSelectedId(initialSelectedId);
    setSelectedId(initialSelectedId ?? null);
  }
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All');
  const [contactOpen, setContactOpen] = useState(false);
  const [messageText, setMessageText] = useState('');

  const merchantMap = useMemo(
    () => Object.fromEntries(merchants.map((m) => [m.id, m])),
    [merchants]
  );
  const providerMap = useMemo(
    () => Object.fromEntries(providers.map((p) => [p.id, p])),
    [providers]
  );
  const spaceMap = useMemo(
    () => Object.fromEntries(spaces.map((s) => [s.id, s])),
    [spaces]
  );

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === (selectedId ?? initialSelectedId)) ?? null,
    [requests, selectedId, initialSelectedId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      const mName = merchantMap[r.merchantId]?.businessName ?? '';
      return (
        r.id.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.productCategory.toLowerCase().includes(q) ||
        r.preferredLocation.toLowerCase().includes(q) ||
        mName.toLowerCase().includes(q)
      );
    });
  }, [requests, search, statusFilter, merchantMap]);

  const backToList = () => {
    setSelectedId(null);
    onClearInitialSelected?.();
  };

  if (selectedRequest) {
    const merchant = merchantMap[selectedRequest.merchantId];
    const matchedSpace = selectedRequest.matchedSpaceId ? spaceMap[selectedRequest.matchedSpaceId] : null;
    const assignedProvider = selectedRequest.assignedProviderId
      ? providerMap[selectedRequest.assignedProviderId]
      : null;

    return (
      <div>
        <button
          type="button"
          onClick={backToList}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#666675] hover:text-[#202020] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storage Requests</span>
        </button>

        <div className="bg-white border border-[#EAEAF0] rounded-xl p-6 mb-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#777777] mb-1">
                <span className="font-mono">{selectedRequest.id}</span>
                <span aria-hidden="true">·</span>
                <span>Submitted {formatDate(selectedRequest.submittedAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedRequest.productCategory}</span>
              </div>
              <h1 className="font-display text-[22px] font-semibold text-[#202020]">
                {selectedRequest.productName}
              </h1>
              <div className="mt-2">
                <StatusLabel status={selectedRequest.status} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(selectedRequest.status === 'New' || selectedRequest.status === 'Under Review') && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateRequest({ ...selectedRequest, status: 'Approved for Matching' });
                    onNotify(`${selectedRequest.id} approved for space matching.`, 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-white bg-[#16A36A] hover:bg-[#128959] rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve for Matching</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('matching', selectedRequest.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>Find Suitable Spaces</span>
              </button>

              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Contact Merchant</span>
              </button>

              {selectedRequest.status !== 'Rejected' && selectedRequest.status !== 'Matched' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateRequest({ ...selectedRequest, status: 'Rejected' });
                    onNotify(`${selectedRequest.id} marked as rejected.`, 'warning');
                  }}
                  className="px-3.5 py-2 text-[13px] font-medium text-[#E05252] bg-white border border-[#F3D1D1] hover:bg-[#FFF5F5] rounded-lg cursor-pointer"
                >
                  Reject
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Product Info */}
          <div className="lg:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-5 space-y-5">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-2">
                Product Information
              </h2>
              <p className="text-[13.5px] text-[#555562] leading-relaxed">
                {selectedRequest.productDescription}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#F0F0F5] text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#888896]">Quantity</div>
                <div className="font-semibold text-[#202020] tabular-nums mt-0.5">
                  {selectedRequest.quantity} {selectedRequest.unitLabel}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#888896]">Estimated Dimensions</div>
                <div className="font-medium text-[#202020] mt-0.5">{selectedRequest.estimatedDimensions}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#888896]">Monthly Budget Cap</div>
                <div className="font-semibold text-[#202020] tabular-nums mt-0.5">
                  {formatMoney(selectedRequest.maxMonthlyBudget, currency)}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0F0F5]">
              <h3 className="text-[13px] font-semibold text-[#202020] mb-2">
                Special Storage Requirements
              </h3>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#555562]">
                {selectedRequest.specialRequirements.map((req) => (
                  <li key={req} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#8E60FF]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#F0F0F5]">
              <h3 className="text-[13px] font-semibold text-[#202020] mb-1">
                Additional Instructions
              </h3>
              <p className="text-[13px] text-[#555562]">{selectedRequest.instructions}</p>
            </div>
          </div>

          {/* Right Column: Merchant + Requirements */}
          <div className="space-y-4">
            <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
              <h2 className="font-display text-[15px] font-semibold text-[#202020] mb-3">
                Storage Requirements
              </h2>
              <dl className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#777777] flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Required Space
                  </dt>
                  <dd className="font-semibold text-[#202020] tabular-nums">
                    {selectedRequest.requiredCapacitySqm} sqm
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#777777] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Preferred Hub
                  </dt>
                  <dd className="font-medium text-[#202020]">{selectedRequest.preferredLocation}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#777777] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Duration
                  </dt>
                  <dd className="font-medium text-[#202020] tabular-nums">
                    {selectedRequest.durationMonths} months
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#777777] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Start Date
                  </dt>
                  <dd className="font-medium text-[#202020] tabular-nums">
                    {formatDate(selectedRequest.preferredStartDate)}
                  </dd>
                </div>
              </dl>
            </div>

            {merchant && (
              <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
                <h2 className="font-display text-[15px] font-semibold text-[#202020] mb-2">
                  Merchant Information
                </h2>
                <div className="text-[14px] font-semibold text-[#202020]">{merchant.businessName}</div>
                <div className="text-[12.5px] text-[#777777] mt-0.5">{merchant.contactPerson}</div>
                <div className="mt-3 space-y-1.5 text-[12.5px] text-[#555562]">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#888896]" />
                    <span>{merchant.email}</span>
                  </div>
                  <div className="tabular-nums">{merchant.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('merchants', merchant.id)}
                  className="mt-4 w-full py-2 text-[12.5px] font-medium text-[#8E60FF] bg-[#F1EBFF] hover:bg-[#E7DCFF] rounded-lg cursor-pointer"
                >
                  Open Merchant Profile
                </button>
              </div>
            )}

            {(matchedSpace || assignedProvider) && (
              <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
                <h2 className="font-display text-[15px] font-semibold text-[#202020] mb-2">
                  Assigned Match
                </h2>
                {matchedSpace && (
                  <div className="text-[13px] font-medium text-[#202020]">{matchedSpace.name}</div>
                )}
                {assignedProvider && (
                  <div className="text-[12.5px] text-[#777777] mt-0.5">
                    Provider: {assignedProvider.businessName}
                  </div>
                )}
                {matchedSpace && (
                  <button
                    type="button"
                    onClick={() => onNavigate('spaces', matchedSpace.id)}
                    className="mt-3 text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                  >
                    Inspect assigned facility
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <Modal
          open={contactOpen}
          onClose={() => setContactOpen(false)}
          title={`Contact ${merchant?.businessName ?? 'Merchant'}`}
          subtitle={`Regarding ${selectedRequest.id} — ${selectedRequest.productName}`}
          maxWidth="max-w-lg"
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onNotify(`Request update sent to ${merchant?.contactPerson ?? 'merchant'} (demo).`, 'success');
              setMessageText('');
              setContactOpen(false);
            }}
          >
            <textarea
              required
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Request extra dimensions, confirm delivery dates, or share matched facility options..."
              className="w-full px-3 py-2 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="px-4 py-2 text-[13px] font-medium text-[#555562] hover:bg-[#F3F3F8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
              >
                Send Message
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
        title="Storage Requests"
        description="Review incoming merchant storage requirements, request clarifications, and approve qualified demand for space matching."
        actions={
          <button
            type="button"
            onClick={() => onNavigate('matching')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
          >
            <GitCompareArrows className="w-4 h-4" />
            <span>Go to Space Matching</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
        <MetricCard label="Total" value={requests.length} subtext="All requests" icon={<ClipboardList className="w-4 h-4" />} />
        <MetricCard label="New" value={requests.filter((r) => r.status === 'New').length} subtext="Unreviewed" icon={<Clock className="w-4 h-4" />} />
        <MetricCard label="Under Review" value={requests.filter((r) => r.status === 'Under Review').length} subtext="Ops checking" icon={<ClipboardList className="w-4 h-4" />} />
        <MetricCard label="Awaiting Provider" value={requests.filter((r) => r.status === 'Awaiting Provider').length} subtext="Confirmation sent" icon={<Clock className="w-4 h-4" />} />
        <MetricCard label="Matched" value={requests.filter((r) => r.status === 'Matched' || r.status === 'Completed').length} subtext="Assigned space" icon={<CheckCircle2 className="w-4 h-4" />} />
        <MetricCard label="Rejected" value={requests.filter((r) => r.status === 'Rejected').length} subtext="Closed out" icon={<XCircle className="w-4 h-4" />} />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <SegmentedTabs
            active={statusFilter}
            onChange={setStatusFilter}
            items={[
              { id: 'All', label: 'All', count: requests.length },
              { id: 'New', label: 'New' },
              { id: 'Under Review', label: 'Under Review' },
              { id: 'Approved for Matching', label: 'Ready to Match' },
              { id: 'Awaiting Provider', label: 'Awaiting Provider' },
              { id: 'Matched', label: 'Matched' },
            ]}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search requests..."
            className="w-full xl:w-72"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No storage requests match"
            description="Clear filters to view all incoming merchant storage requests."
            actionLabel="Show All Requests"
            onAction={() => {
              setStatusFilter('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[980px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">Request ID</th>
                  <th className="py-3 px-4">Merchant</th>
                  <th className="py-3 px-4">Product & Category</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Required</th>
                  <th className="py-3 px-4">Preferred Location</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-[12.5px] text-[#555562]">{r.id}</td>
                    <td className="py-3 px-4 font-medium text-[#202020]">
                      {merchantMap[r.merchantId]?.businessName ?? r.merchantId}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className="font-medium text-[#202020] hover:text-[#8E60FF] text-left cursor-pointer"
                      >
                        {r.productName}
                      </button>
                      <div className="text-[11.5px] text-[#777777]">{r.productCategory}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#555562]">
                      {r.quantity} {r.unitLabel}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                      {r.requiredCapacitySqm} sqm
                    </td>
                    <td className="py-3 px-4 text-[#555562]">{r.preferredLocation}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#555562]">
                      {r.durationMonths} mo
                    </td>
                    <td className="py-3 px-4 text-[#777777] tabular-nums">
                      {formatDate(r.submittedAt)}
                    </td>
                    <td className="py-3 px-4"><StatusLabel status={r.status} /></td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className="text-[12.5px] font-medium text-[#8E60FF] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Review
                      </button>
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
