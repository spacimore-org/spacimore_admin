import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitCompareArrows,
  MapPin,
  Send,
  ShieldCheck,
  Warehouse,
} from 'lucide-react';
import {
  CurrencyCode,
  Merchant,
  Provider,
  StorageRequest,
  StorageSpace,
} from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import {
  EmptyState,
  PageHeader,
  StatusLabel,
} from '../ui/Primitives';

interface SpaceMatchingViewProps {
  currency: CurrencyCode;
  requests: StorageRequest[];
  spaces: StorageSpace[];
  merchants: Merchant[];
  providers: Provider[];
  initialRequestId?: string | null;
  onAssignMatch: (requestId: string, spaceId: string, mode: 'confirm' | 'await') => void;
}

interface MatchCandidate {
  space: StorageSpace;
  provider?: Provider;
  fitPct: number;
  estimatedMonthly: number;
  reasons: string[];
  locationMatch: boolean;
  capacityOk: boolean;
  budgetOk: boolean;
}

export const SpaceMatchingView: React.FC<SpaceMatchingViewProps> = ({
  currency,
  requests,
  spaces,
  merchants,
  providers,
  initialRequestId,
  onAssignMatch,
}) => {
  const openRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === 'Approved for Matching' ||
          r.status === 'New' ||
          r.status === 'Under Review' ||
          r.status === 'Awaiting Provider'
      ),
    [requests]
  );

  const [selectedReqId, setSelectedReqId] = useState<string>(
    initialRequestId && openRequests.some((r) => r.id === initialRequestId)
      ? initialRequestId
      : openRequests[0]?.id ?? ''
  );
  const [previousRequestContext, setPreviousRequestContext] = useState({
    initialRequestId,
    openRequests,
  });

  if (
    initialRequestId !== previousRequestContext.initialRequestId ||
    openRequests !== previousRequestContext.openRequests
  ) {
    setPreviousRequestContext({ initialRequestId, openRequests });
    if (initialRequestId && openRequests.some((r) => r.id === initialRequestId)) {
      setSelectedReqId(initialRequestId);
    }
  }

  const merchantMap = useMemo(
    () => Object.fromEntries(merchants.map((m) => [m.id, m])),
    [merchants]
  );
  const providerMap = useMemo(
    () => Object.fromEntries(providers.map((p) => [p.id, p])),
    [providers]
  );

  const activeRequest =
    openRequests.find((r) => r.id === selectedReqId) ?? openRequests[0] ?? null;

  const [onlyLocationMatch, setOnlyLocationMatch] = useState(false);

  const candidates = useMemo<MatchCandidate[]>(() => {
    if (!activeRequest) return [];

    return spaces
      .filter((s) => s.availability !== 'Unavailable' && s.availability !== 'Occupied')
      .map((space) => {
        const provider = providerMap[space.providerId];
        const locationMatch =
          space.location.toLowerCase().includes(activeRequest.preferredLocation.toLowerCase()) ||
          activeRequest.preferredLocation.toLowerCase().includes(space.location.toLowerCase());
        const capacityOk = space.availableCapacitySqm >= activeRequest.requiredCapacitySqm;

        // Proportional monthly pricing estimate based on requested sqm
        const ratio = Math.min(1, Math.max(0.35, activeRequest.requiredCapacitySqm / Math.max(1, space.totalCapacitySqm)));
        const estimatedMonthly = Math.round(space.pricePerMonth * ratio);
        const budgetOk = estimatedMonthly <= activeRequest.maxMonthlyBudget;

        const allSpaceFeatures = [...space.conditions, ...space.securityFeatures].map((x) => x.toLowerCase());
        const matchedReqs = activeRequest.specialRequirements.filter((req) =>
          allSpaceFeatures.some((f) => f.includes(req.toLowerCase().split(' ')[0]))
        );

        let score = 0;
        const reasons: string[] = [];
        if (locationMatch) {
          score += 35;
          reasons.push(`Same hub (${space.location})`);
        }
        if (capacityOk) {
          score += 30;
          reasons.push(`${space.availableCapacitySqm} sqm free fits ${activeRequest.requiredCapacitySqm} sqm`);
        } else {
          reasons.push(`Short by ${activeRequest.requiredCapacitySqm - space.availableCapacitySqm} sqm`);
        }
        if (budgetOk) {
          score += 15;
          reasons.push(`Within ${formatMoney(activeRequest.maxMonthlyBudget, currency)} budget`);
        }
        if (provider?.verificationStatus === 'Verified') {
          score += 10;
          reasons.push('Verified provider');
        }
        if (activeRequest.specialRequirements.length > 0) {
          const reqRatio = matchedReqs.length / activeRequest.specialRequirements.length;
          score += Math.round(reqRatio * 10);
          if (matchedReqs.length > 0) {
            reasons.push(`${matchedReqs.length}/${activeRequest.specialRequirements.length} requirements met`);
          }
        }

        return {
          space,
          provider,
          fitPct: Math.min(99, Math.max(25, score)),
          estimatedMonthly,
          reasons,
          locationMatch,
          capacityOk,
          budgetOk,
        };
      })
      .filter((c) => (!onlyLocationMatch ? true : c.locationMatch))
      .sort((a, b) => b.fitPct - a.fitPct);
  }, [activeRequest, spaces, providerMap, onlyLocationMatch, currency]);

  return (
    <div>
      <PageHeader
        title="Space Matching"
        description="Pair approved merchant storage requests with verified facilities ranked by location, capacity fit, conditions, and budget."
      />

      {openRequests.length === 0 ? (
        <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
          <EmptyState
            title="All open requests are matched"
            description="Every pending merchant storage request has already been paired with a partner facility."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Queue: Requests waiting for match */}
          <div className="xl:col-span-4 bg-white border border-[#EAEAF0] rounded-xl overflow-hidden flex flex-col max-h-[760px]">
            <div className="px-4 py-3.5 border-b border-[#EAEAF0] flex items-center justify-between">
              <h2 className="font-display text-[14.5px] font-semibold text-[#202020]">
                Requests Queue
              </h2>
              <span className="text-[12px] text-[#777777] tabular-nums">
                {openRequests.length} open
              </span>
            </div>

            <ul className="divide-y divide-[#F1F1F6] overflow-y-auto flex-1">
              {openRequests.map((req) => {
                const active = activeRequest?.id === req.id;
                const m = merchantMap[req.merchantId];
                return (
                  <li key={req.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedReqId(req.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? 'bg-[#F5F1FF]' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] mb-1">
                        <span className="font-mono font-medium text-[#555562]">{req.id}</span>
                        <StatusLabel status={req.status} />
                      </div>
                      <div className="font-medium text-[13.5px] text-[#202020] leading-snug">
                        {req.productName}
                      </div>
                      <div className="text-[12px] text-[#777777] mt-0.5 truncate">
                        {m?.businessName ?? req.merchantId}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[12px] text-[#555562] tabular-nums">
                        <span>{req.requiredCapacitySqm} sqm</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.preferredLocation}</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.durationMonths} mo</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Panel: Selected Request Summary + Compatible Space Cards */}
          <div className="xl:col-span-8 space-y-4">
            {activeRequest && (
              <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[12px] text-[#777777]">
                      <GitCompareArrows className="w-3.5 h-3.5 text-[#8E60FF]" />
                      <span className="font-mono">{activeRequest.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>Start {formatDate(activeRequest.preferredStartDate)}</span>
                    </div>
                    <h2 className="font-display text-[18px] font-semibold text-[#202020] mt-1">
                      {activeRequest.productName}
                    </h2>
                    <div className="text-[13px] text-[#555562] mt-1">
                      {merchantMap[activeRequest.merchantId]?.businessName} ·{' '}
                      <span className="font-medium text-[#202020] tabular-nums">
                        {activeRequest.requiredCapacitySqm} sqm
                      </span>{' '}
                      for {activeRequest.durationMonths} months in{' '}
                      <span className="font-medium text-[#202020]">
                        {activeRequest.preferredLocation}
                      </span>{' '}
                      (budget up to {formatMoney(activeRequest.maxMonthlyBudget, currency)}/mo)
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#444450] whitespace-nowrap cursor-pointer shrink-0 pt-1">
                    <input
                      type="checkbox"
                      checked={onlyLocationMatch}
                      onChange={(e) => setOnlyLocationMatch(e.target.checked)}
                      className="accent-[#8E60FF] w-4 h-4 rounded"
                    />
                    <span>Same hub only</span>
                  </label>
                </div>
                <div className="mt-3 pt-3 border-t border-[#F1F1F6] flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#666675]">
                  <span className="font-medium text-[#202020]">Required features:</span>
                  {activeRequest.specialRequirements.map((r) => (
                    <span key={r}>{r}</span>
                  ))}
                </div>
              </div>
            )}

            {candidates.length === 0 ? (
              <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
                <EmptyState
                  title="No matching spaces in this filter"
                  description="Uncheck 'Same hub only' to see available storage spaces in neighboring cities."
                  actionLabel="Show All Available Spaces"
                  onAction={() => setOnlyLocationMatch(false)}
                />
              </div>
            ) : (
              <div className="space-y-3">
                {candidates.map((cand) => {
                  const { space, provider, fitPct, estimatedMonthly, reasons } = cand;
                  return (
                    <div
                      key={space.id}
                      className="bg-white border border-[#EAEAF0] rounded-xl p-5 hover:border-[#C7B2FF] transition-colors flex flex-col gap-3"
                    >
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[11.5px] text-[#777777]">
                                <span className="font-mono">{space.id}</span>
                                <span aria-hidden="true">·</span>
                                <span>{space.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3" /> {space.location}
                                </span>
                              </div>
                              <h3 className="font-display text-[15.5px] font-semibold text-[#202020] mt-0.5 truncate">
                                {space.name}
                              </h3>
                              <div className="text-[12.5px] text-[#666675] flex items-center gap-1.5 mt-0.5">
                                <Warehouse className="w-3.5 h-3.5 text-[#888896]" />
                                <span>{provider?.businessName ?? space.providerId}</span>
                                {provider?.verificationStatus === 'Verified' && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A36A]" aria-label="Verified provider" />
                                )}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[11px] font-medium text-[#777777]">Compatibility</div>
                              <div className="font-display text-[19px] font-semibold text-[#8E60FF] tabular-nums leading-tight">
                                {fitPct}%
                              </div>
                            </div>
                          </div>

                          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[12px] text-[#666675] bg-[#FAFBFD] border border-[#F0F0F5] rounded-lg px-3 py-2">
                            <div><span className="text-[#888896]">Dimensions:</span> {space.dimensions}</div>
                            <div><span className="text-[#888896]">Access:</span> {space.accessibility}</div>
                            <div className="sm:col-span-2"><span className="text-[#888896]">Conditions:</span> {space.conditions.join(', ')}</div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-[#555562]">
                            {reasons.map((r) => (
                              <span key={r} className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-[#16A36A]" />
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-[#F1F1F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="text-[12.5px] text-[#555562] tabular-nums">
                            Est.{' '}
                            <span className="font-semibold text-[#202020] text-[14px]">
                              {formatMoney(estimatedMonthly, currency)}/mo
                            </span>{' '}
                            · {space.availableCapacitySqm} sqm free
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onAssignMatch(activeRequest.id, space.id, 'await')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Ask Provider</span>
                            </button>
                            <button
                              type="button"
                              disabled={!cand.capacityOk}
                              onClick={() => onAssignMatch(activeRequest.id, space.id, 'confirm')}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium rounded-lg whitespace-nowrap transition-colors ${
                                cand.capacityOk
                                  ? 'text-white bg-[#8E60FF] hover:bg-[#7847F5] cursor-pointer'
                                  : 'text-[#9999A6] bg-[#F0F0F5] cursor-not-allowed'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Assign & Book</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
