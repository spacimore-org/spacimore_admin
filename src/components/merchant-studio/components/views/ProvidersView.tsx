import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  CurrencyCode,
  NavId,
  Provider,
  ProviderVerificationStatus,
  StorageSpace,
  VerificationDoc,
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

interface ProvidersViewProps {
  currency: CurrencyCode;
  providers: Provider[];
  spaces: StorageSpace[];
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onUpdateProvider: (provider: Provider) => void;
  onNavigate: (nav: NavId, entityId?: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const ProvidersView: React.FC<ProvidersViewProps> = ({
  currency,
  providers,
  spaces,
  initialSelectedId,
  onClearInitialSelected,
  onUpdateProvider,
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
  const [filter, setFilter] = useState<'All' | ProviderVerificationStatus | 'Suspended'>('All');
  const [previewDoc, setPreviewDoc] = useState<VerificationDoc | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactMessage, setContactMessage] = useState('');

  const selectedProvider = useMemo(
    () => providers.find((p) => p.id === (selectedId ?? initialSelectedId)) ?? null,
    [providers, selectedId, initialSelectedId]
  );

  const spacesByProvider = useMemo(() => {
    const map: Record<string, StorageSpace[]> = {};
    spaces.forEach((s) => {
      if (!map[s.providerId]) map[s.providerId] = [];
      map[s.providerId].push(s);
    });
    return map;
  }, [spaces]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return providers.filter((p) => {
      if (filter === 'Suspended' && p.status !== 'Suspended') return false;
      if (filter !== 'All' && filter !== 'Suspended' && p.verificationStatus !== filter) return false;
      if (!q) return true;
      return (
        p.businessName.toLowerCase().includes(q) ||
        p.contactPerson.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [providers, search, filter]);

  const backToList = () => {
    setSelectedId(null);
    onClearInitialSelected?.();
  };

  if (selectedProvider) {
    const pSpaces = spacesByProvider[selectedProvider.id] ?? [];
    const totalCap = pSpaces.reduce((s, sp) => s + sp.totalCapacitySqm, 0);
    const availCap = pSpaces.reduce((s, sp) => s + sp.availableCapacitySqm, 0);
    const occCap = Math.max(0, totalCap - availCap);

    return (
      <div>
        <button
          type="button"
          onClick={backToList}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#666675] hover:text-[#202020] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storage Providers</span>
        </button>

        <div className="bg-white border border-[#EAEAF0] rounded-xl p-6 mb-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#777777] mb-1">
                <span className="font-mono">{selectedProvider.id}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProvider.providerType}</span>
                <span aria-hidden="true">·</span>
                <span>Joined {formatDate(selectedProvider.registeredAt)}</span>
              </div>
              <h1 className="font-display text-[22px] font-semibold text-[#202020]">
                {selectedProvider.businessName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <StatusLabel status={selectedProvider.verificationStatus} />
                <StatusLabel status={selectedProvider.status} />
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#202020] tabular-nums">
                  <Star className="w-3.5 h-3.5 text-[#F2A93B] fill-[#F2A93B]" />
                  {selectedProvider.rating.toFixed(1)}
                  <span className="text-[#777777] font-normal">({selectedProvider.reviewCount} reviews)</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedProvider.verificationStatus !== 'Verified' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProvider({
                      ...selectedProvider,
                      verificationStatus: 'Verified',
                      documents: selectedProvider.documents.map((d) => ({ ...d, status: 'Verified' })),
                    });
                    onNotify(`${selectedProvider.businessName} verified and approved.`, 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-white bg-[#16A36A] hover:bg-[#128959] rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Provider</span>
                </button>
              )}
              {selectedProvider.verificationStatus !== 'Docs Requested' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProvider({
                      ...selectedProvider,
                      verificationStatus: 'Docs Requested',
                    });
                    onNotify(`Additional documents requested from ${selectedProvider.businessName}.`, 'info');
                  }}
                  className="px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
                >
                  Request Docs
                </button>
              )}
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#8E60FF] bg-[#F1EBFF] hover:bg-[#E7DCFF] rounded-lg cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Contact</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = selectedProvider.status === 'Suspended' ? 'Active' : 'Suspended';
                  onUpdateProvider({ ...selectedProvider, status: next });
                  onNotify(`${selectedProvider.businessName} marked ${next}.`, next === 'Suspended' ? 'warning' : 'success');
                }}
                className="px-3.5 py-2 text-[13px] font-medium text-[#E05252] bg-white border border-[#F3D1D1] hover:bg-[#FFF5F5] rounded-lg cursor-pointer"
              >
                {selectedProvider.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#F0F0F5] text-[13px]">
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Contact</div>
                <div className="font-medium text-[#202020]">{selectedProvider.contactPerson}</div>
                <div className="text-[#555562]">{selectedProvider.email}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Phone</div>
                <div className="font-medium text-[#202020] tabular-nums">{selectedProvider.phone}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#888896] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#888896]">Facility Address</div>
                <div className="font-medium text-[#202020]">{selectedProvider.address}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Performance + Storage Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-4">
            <div className="text-[12px] text-[#777777]">Total Capacity</div>
            <div className="font-display text-[22px] font-semibold text-[#202020] tabular-nums mt-1">
              {totalCap.toLocaleString()} sqm
            </div>
            <div className="text-[12px] text-[#777777] mt-1 tabular-nums">{pSpaces.length} listed spaces</div>
          </div>
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-4">
            <div className="text-[12px] text-[#777777]">Available / Occupied</div>
            <div className="font-display text-[22px] font-semibold text-[#202020] tabular-nums mt-1">
              {availCap} / {occCap}
            </div>
            <div className="text-[12px] text-[#777777] mt-1">sqm breakdown</div>
          </div>
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-4">
            <div className="text-[12px] text-[#777777]">Completed / Cancelled</div>
            <div className="font-display text-[22px] font-semibold text-[#202020] tabular-nums mt-1">
              {selectedProvider.completedBookings} / {selectedProvider.cancelledBookings}
            </div>
            <div className="text-[12px] text-[#16A36A] mt-1">
              {Math.round(
                (selectedProvider.completedBookings /
                  Math.max(1, selectedProvider.completedBookings + selectedProvider.cancelledBookings)) *
                  100
              )}
              % fulfillment rate
            </div>
          </div>
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-4">
            <div className="text-[12px] text-[#777777]">Revenue Generated</div>
            <div className="font-display text-[22px] font-semibold text-[#202020] tabular-nums mt-1">
              {formatMoney(selectedProvider.revenueGenerated, currency, currency === 'NGN')}
            </div>
            <div className="text-[12px] text-[#777777] mt-1">Lifetime gross volume</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Verification Documents */}
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
            <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1">
              Verification Documents
            </h2>
            <p className="text-[12.5px] text-[#777777] mb-4">
              Identity, business registration, and property authorization records
            </p>
            <ul className="divide-y divide-[#F1F1F6]">
              {selectedProvider.documents.map((doc) => (
                <li key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#8E60FF] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#202020] truncate">
                        {doc.name}
                      </div>
                      <div className="text-[11.5px] text-[#777777]">
                        {doc.type} · {doc.fileSize} · {formatDate(doc.uploadedAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusLabel status={doc.status} />
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                    >
                      Preview
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Listed Spaces */}
          <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
            <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1">
              Listed Storage Spaces
            </h2>
            <p className="text-[12.5px] text-[#777777] mb-4">
              Facilities operated under this provider account
            </p>
            {pSpaces.length === 0 ? (
              <EmptyState
                title="No spaces listed"
                description="Add a facility manually or await provider submission."
              />
            ) : (
              <ul className="divide-y divide-[#F1F1F6]">
                {pSpaces.map((sp) => (
                  <li key={sp.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#202020] truncate">
                        {sp.name}
                      </div>
                      <div className="text-[11.5px] text-[#777777] tabular-nums">
                        {sp.category} · {sp.availableCapacitySqm}/{sp.totalCapacitySqm} sqm free
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusLabel status={sp.availability} />
                      <button
                        type="button"
                        onClick={() => onNavigate('spaces', sp.id)}
                        className="text-[12.5px] font-medium text-[#8E60FF] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <Modal
          open={Boolean(previewDoc)}
          onClose={() => setPreviewDoc(null)}
          title={previewDoc?.name ?? 'Document Preview'}
          subtitle={`${previewDoc?.type ?? ''} · Mock attachment preview`}
          maxWidth="max-w-lg"
        >
          <div className="border border-dashed border-[#D6D6E2] rounded-xl bg-[#FAFBFD] p-8 text-center">
            <FileText className="w-10 h-10 text-[#8E60FF] mx-auto mb-3" />
            <div className="font-medium text-[14px] text-[#202020]">{previewDoc?.name}</div>
            <p className="text-[12.5px] text-[#777777] mt-1">
              Simulated compliance document preview ({previewDoc?.fileSize}). Uploaded on{' '}
              {previewDoc ? formatDate(previewDoc.uploadedAt) : ''}.
            </p>
            <div className="mt-4 flex justify-center">
              {previewDoc && <StatusLabel status={previewDoc.status} />}
            </div>
          </div>
        </Modal>

        <Modal
          open={contactOpen}
          onClose={() => setContactOpen(false)}
          title={`Message ${selectedProvider.businessName}`}
          subtitle={`To: ${selectedProvider.contactPerson} (${selectedProvider.email})`}
          maxWidth="max-w-lg"
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onNotify(`Message sent to ${selectedProvider.contactPerson} (demo).`, 'success');
              setContactMessage('');
              setContactOpen(false);
            }}
          >
            <textarea
              required
              rows={4}
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              placeholder="Write a coordination message regarding availability, verification, or upcoming check-ins..."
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
        title="Storage Providers"
        description="Verify property owners and commercial warehouse operators supplying temporary storage across the marketplace."
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <MetricCard
          label="Total Providers"
          value={providers.length}
          subtext="All partners"
          icon={<Building2 className="w-4 h-4" />}
        />
        <MetricCard
          label="Verified"
          value={providers.filter((p) => p.verificationStatus === 'Verified').length}
          subtext="Compliance cleared"
          icon={<ShieldCheck className="w-4 h-4" />}
        />
        <MetricCard
          label="Pending Verification"
          value={providers.filter((p) => p.verificationStatus === 'Pending Verification' || p.verificationStatus === 'Docs Requested').length}
          subtext="Awaiting review"
          icon={<Clock className="w-4 h-4" />}
        />
        <MetricCard
          label="Active Providers"
          value={providers.filter((p) => p.status === 'Active').length}
          subtext="Accepting bookings"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <MetricCard
          label="Suspended"
          value={providers.filter((p) => p.status === 'Suspended').length}
          subtext="Temporarily paused"
          icon={<ShieldAlert className="w-4 h-4" />}
        />
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#EAEAF0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            active={filter}
            onChange={setFilter}
            items={[
              { id: 'All', label: 'All', count: providers.length },
              {
                id: 'Verified',
                label: 'Verified',
                count: providers.filter((p) => p.verificationStatus === 'Verified').length,
              },
              {
                id: 'Pending Verification',
                label: 'Pending',
                count: providers.filter((p) => p.verificationStatus === 'Pending Verification').length,
              },
              {
                id: 'Docs Requested',
                label: 'Docs Requested',
                count: providers.filter((p) => p.verificationStatus === 'Docs Requested').length,
              },
              {
                id: 'Suspended',
                label: 'Suspended',
                count: providers.filter((p) => p.status === 'Suspended').length,
              },
            ]}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search providers..."
            className="w-full lg:w-72"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No providers found"
            description="Adjust your search or verification status filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setFilter('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[980px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                  <th className="py-3 px-5">Provider ID</th>
                  <th className="py-3 px-4">Provider / Business</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Spaces</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-[12.5px] text-[#555562] tabular-nums">
                      {p.id}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="font-medium text-[#202020] hover:text-[#8E60FF] text-left cursor-pointer"
                      >
                        {p.businessName}
                      </button>
                      <div className="text-[11.5px] text-[#777777]">{p.providerType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#202020]">{p.contactPerson}</div>
                      <div className="text-[11.5px] text-[#777777]">{p.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-[#555562]">{p.city}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#202020]">
                      {(spacesByProvider[p.id] ?? []).length}
                    </td>
                    <td className="py-3 px-4"><StatusLabel status={p.verificationStatus} /></td>
                    <td className="py-3 px-4"><StatusLabel status={p.status} /></td>
                    <td className="py-3 px-4 text-[#777777] tabular-nums">
                      {formatDate(p.registeredAt)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(p.id)}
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
    </div>
  );
};
