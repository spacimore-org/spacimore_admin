import React, { useMemo, useState } from 'react';
import { Calculator, Check, X } from 'lucide-react';
import { StoragePackageTier } from '../../types';
import { BASE_NGN_PER_USD, formatNgnExact, formatUsdExact } from '../../utils/format';

interface PricingPlansViewProps {
  tiers: StoragePackageTier[];
  exchangeRateNgnPerUsd: number;
  fixedServiceFeeNgn: number;
  onSelectTier?: (tier: StoragePackageTier) => void;
  onEditGlobalRate?: () => void;
}

const PLAN_CHECKLIST: Record<
  StoragePackageTier['id'],
  { label: string; included: boolean }[]
> = {
  passive: [
    { label: 'Temporary Storage Allocation', included: true },
    { label: 'Direct Merchant Self-Packing', included: true },
    { label: 'Host 20-Min Micro-Packing Array', included: false },
    { label: 'Multi-State Cross-Docking Network', included: false },
    { label: 'HQ Unboxing, QC & SKU Barcoding', included: false },
  ],
  active: [
    { label: 'Temporary Storage Allocation', included: true },
    { label: 'Full Storage Matching', included: true },
    { label: 'Host 20-Min Micro-Packing Array', included: true },
    { label: 'Multi-State Cross-Docking Network', included: false },
    { label: 'HQ Unboxing, QC & SKU Barcoding', included: false },
  ],
  hfc: [
    { label: 'Temporary Storage Allocation', included: true },
    { label: 'Full Storage Matching', included: true },
    { label: 'Host 20-Min Micro-Packing Array', included: true },
    { label: 'Multi-State Cross-Docking Network', included: true },
    { label: 'HQ Unboxing, QC & SKU Barcoding', included: false },
  ],
  sfs: [
    { label: 'Direct Central HQ Bulk Intake', included: true },
    { label: 'Unboxing & Quality Control (QC)', included: true },
    { label: 'SKU Barcode Printing Included', included: true },
    { label: 'Full Hub Distribution Mapping', included: true },
    { label: 'Variable Processing / Kg Billing', included: true },
  ],
};

/* Subtle geometric wave mesh echoing the pricing card showcase backdrop */
const WaveBackdrop: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1440 420"
    preserveAspectRatio="none"
    className="pointer-events-none select-none absolute inset-x-0 top-24 w-full h-[360px] opacity-55"
  >
    {Array.from({ length: 12 }).map((_, i) => {
      const yOffset = i * 11;
      const ctrl1 = 60 + i * 14;
      const ctrl2 = 280 - i * 8;
      return (
        <path
          key={i}
          d={`M -40 ${300 - yOffset} C 300 ${ctrl1}, 580 ${ctrl2}, 900 ${145 + yOffset * 0.6} C 1150 ${70 + yOffset}, 1300 ${210 + yOffset * 0.4}, 1480 ${160 + yOffset * 0.5}`}
          fill="none"
          stroke={i % 3 === 0 ? '#D8D0F5' : '#E6E7F0'}
          strokeWidth="1"
        />
      );
    })}
  </svg>
);

export const PricingPlansView: React.FC<PricingPlansViewProps> = ({
  tiers,
  exchangeRateNgnPerUsd,
  fixedServiceFeeNgn,
  onSelectTier,
  onEditGlobalRate,
}) => {
  const [selectedTierId, setSelectedTierId] = useState<StoragePackageTier['id']>('sfs');
  const [weightKgInput, setWeightKgInput] = useState<string>('12.5');

  const globalRate = exchangeRateNgnPerUsd > 0 ? exchangeRateNgnPerUsd : BASE_NGN_PER_USD;

  const selectedTier = useMemo(
    () => tiers.find((t) => t.id === selectedTierId) ?? tiers[tiers.length - 1],
    [tiers, selectedTierId]
  );

  const rawWeight = Number.parseFloat(weightKgInput);
  const parsedWeight = Math.max(0, Number.isNaN(rawWeight) ? 0 : rawWeight);
  const ratePerKgUsd = selectedTier.weightFeePerKgUsd;
  const ratePerKgNgn = ratePerKgUsd * globalRate;

  const summary = useMemo(() => {
    const monthlyUsd = selectedTier.monthlyUsd;
    const monthlyNgn = monthlyUsd * globalRate;
    const weightUsd = parsedWeight * ratePerKgUsd;
    const weightNgn = weightUsd * globalRate;
    const serviceFeeUsd = fixedServiceFeeNgn / globalRate;
    const totalNgn = monthlyNgn + weightNgn + fixedServiceFeeNgn;
    const totalUsd = monthlyUsd + weightUsd + serviceFeeUsd;
    return {
      monthlyUsd,
      monthlyNgn,
      weightUsd,
      weightNgn,
      serviceFeeUsd,
      serviceFeeNgn: fixedServiceFeeNgn,
      totalUsd,
      totalNgn,
    };
  }, [selectedTier, parsedWeight, ratePerKgUsd, globalRate, fixedServiceFeeNgn]);

  const handleChoose = (tier: StoragePackageTier) => {
    setSelectedTierId(tier.id);
    onSelectTier?.(tier);
  };

  return (
    <div className="space-y-8">
      {/* Centered Hero Header + Elevated Plan Cards with Wave Backdrop */}
      <section className="relative overflow-hidden bg-white border border-[#EAEAF0] rounded-2xl px-5 sm:px-8 py-12 sm:py-14">
        <WaveBackdrop />

        <div className="relative z-10 max-w-2xl mx-auto text-center mb-12">
          <h1
            className="font-display text-[30px] sm:text-[40px] font-bold tracking-tight text-[#202020] leading-[1.15]"
            style={{ textWrap: 'balance' }}
          >
            Choose your operational tier, tailored to scale
          </h1>
          <p className="text-[15px] text-[#777777] mt-3 leading-relaxed">
            Pick the micro-warehousing and fulfillment model that fits your merchant workflow. Prices are automatically computed at the global rate of {formatNgnExact(globalRate)} / $1 USD.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch max-w-[1320px] mx-auto">
          {tiers.map((tier) => {
            const isFeatured = tier.id === 'sfs';
            const isSelected = tier.id === selectedTierId;
            const monthlyNgn = tier.monthlyUsd * globalRate;
            const tierRatePerKgNgn = tier.weightFeePerKgUsd * globalRate;
            const checklist = PLAN_CHECKLIST[tier.id];

            return (
              <div
                key={tier.id}
                className={`relative flex flex-col rounded-2xl p-6 transition-transform duration-200 ${
                  isFeatured
                    ? 'bg-[#5B35C9] text-white shadow-[0_20px_48px_rgba(91,53,201,0.28)]'
                    : isSelected
                    ? 'bg-white text-[#202020] border-2 border-[#8E60FF] shadow-[0_14px_34px_rgba(24,24,34,0.07)]'
                    : 'bg-white text-[#202020] border border-[#EAEAF0] shadow-[0_10px_28px_rgba(24,24,34,0.04)] hover:border-[#CFC0FF]'
                }`}
              >
                {isFeatured && (
                  <span className="absolute -top-3.5 right-5 px-3.5 py-1 rounded-full bg-[#202020] text-white text-[11.5px] font-medium shadow-md whitespace-nowrap">
                    Best choice
                  </span>
                )}

                <div>
                  <div
                    className={`text-[12px] font-semibold tracking-wider uppercase ${
                      isFeatured ? 'text-[#E7DEFF]' : 'text-[#8E60FF]'
                    }`}
                  >
                    {tier.name}
                  </div>
                  <div
                    className={`text-[12.5px] mt-0.5 ${
                      isFeatured ? 'text-white/80' : 'text-[#777777]'
                    }`}
                  >
                    {tier.subtitle}
                  </div>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="font-display text-[40px] font-bold tracking-tight tabular-nums leading-none">
                      ${tier.monthlyUsd}
                    </span>
                    <span
                      className={`text-[13px] ${
                        isFeatured ? 'text-white/80' : 'text-[#777777]'
                      }`}
                    >
                      Per month
                    </span>
                  </div>

                  <div
                    className={`mt-1.5 text-[12.5px] font-mono tabular-nums ${
                      isFeatured ? 'text-[#E7DEFF]' : 'text-[#555562]'
                    }`}
                  >
                    {formatNgnExact(monthlyNgn)} NGN
                    <span className="block mt-0.5 text-[11.5px] font-medium">
                      Global rate: {formatNgnExact(tierRatePerKgNgn)} ({formatUsdExact(tier.weightFeePerKgUsd)}) / kg
                    </span>
                  </div>

                  <p
                    className={`mt-4 text-[13px] leading-relaxed min-h-[60px] ${
                      isFeatured ? 'text-white/85' : 'text-[#666675]'
                    }`}
                  >
                    {tier.description}
                  </p>
                </div>

                <div
                  className={`my-5 border-t ${
                    isFeatured ? 'border-white/20' : 'border-[#EAEAF0]'
                  }`}
                />

                <ul className="space-y-3 mb-7 flex-1">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-start gap-2.5 text-[13px]">
                      {item.included ? (
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isFeatured
                              ? 'bg-white text-[#5B35C9]'
                              : 'bg-[#8E60FF] text-white'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : (
                        <span
                          className="w-5 h-5 rounded-full bg-[#FCECEC] text-[#E08A8A] flex items-center justify-center shrink-0 mt-0.5"
                        >
                          <X className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      )}
                      <span
                        className={`leading-snug ${
                          item.included
                            ? isFeatured
                              ? 'text-white'
                              : 'text-[#333340]'
                            : 'text-[#A0A0AC]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleChoose(tier)}
                  className={`w-full py-3 px-4 rounded-full text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isFeatured
                      ? 'bg-white text-[#202020] hover:bg-[#F3EEFF]'
                      : isSelected
                      ? 'bg-[#8E60FF] text-white hover:bg-[#7847F5]'
                      : 'bg-white text-[#555562] border border-[#D8D8E4] hover:border-[#8E60FF] hover:text-[#8E60FF]'
                  }`}
                >
                  {isSelected
                    ? 'Selected tier'
                    : isFeatured
                    ? 'Get SFS Premium'
                    : `Select ${tier.name.replace(/^The\s+/, '')}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Live Weight Estimator & Automated Inbound Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#EAEAF0] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="w-4 h-4 text-[#8E60FF]" />
            <h2 className="font-display text-[16px] font-semibold text-[#202020]">
              Live Inbound Weight Cost Estimator
            </h2>
          </div>
          <p className="text-[13px] text-[#777777] mb-5">
            Select any operational tier and manually enter the product weight (kg). The per-kg rate automatically updates whenever the global rate ({formatNgnExact(globalRate)} / $1 USD) changes.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-[12.5px] font-medium text-[#444450] sm:col-span-3">
              Selected Operational Tier
              <select
                value={selectedTierId}
                onChange={(e) => setSelectedTierId(e.target.value as StoragePackageTier['id'])}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#EAEAF0] bg-white text-[13px] text-[#202020] outline-none focus:border-[#8E60FF]"
              >
                {tiers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.subtitle} ({formatUsdExact(t.monthlyUsd)} / mo)
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-[12.5px] font-medium text-[#444450] sm:col-span-2">
              Enter Size / Weight (kg)
              <input
                type="number"
                min={0}
                step="0.1"
                value={weightKgInput}
                onChange={(e) => setWeightKgInput(e.target.value)}
                placeholder="e.g. 12.5"
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#EAEAF0] bg-white text-[13px] font-mono tabular-nums text-[#202020] outline-none focus:border-[#8E60FF]"
              />
            </label>

            <div className="block text-[12.5px] font-medium text-[#444450]">
              <div className="flex items-center justify-between gap-2">
                <span>Global Rate</span>
                {onEditGlobalRate && (
                  <button
                    type="button"
                    onClick={onEditGlobalRate}
                    className="text-[11.5px] font-medium text-[#8E60FF] hover:text-[#7847F5] cursor-pointer"
                  >
                    Edit rate
                  </button>
                )}
              </div>
              <div className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#EAEAF0] bg-[#F8F9FC] text-[13px] font-mono font-semibold tabular-nums text-[#202020] flex items-center">
                {formatNgnExact(ratePerKgNgn)} / kg
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#F1F1F6] text-[13px] text-[#555562]">
            <span className="font-semibold text-[#202020]">{selectedTier.name}</span> — {selectedTier.billingLabel}.
            <div className="mt-2 font-mono text-[12.5px] text-[#8E60FF] font-medium tabular-nums">
              {parsedWeight} kg × {formatNgnExact(ratePerKgNgn)} ({formatUsdExact(ratePerKgUsd)})/kg = Dynamic Weight Cost: {formatNgnExact(summary.weightNgn)} ({formatUsdExact(summary.weightUsd)})
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#EAEAF0] rounded-xl p-6 flex flex-col">
          <h2 className="font-display text-[16px] font-semibold text-[#202020] mb-4">
            System Automated Inbound Summary
          </h2>

          <dl className="space-y-3 text-[13px] flex-1">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F2F2F7]">
              <dt className="text-[#555562]">Monthly Storage Subscription Fee</dt>
              <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                {formatUsdExact(summary.monthlyUsd)} / {formatNgnExact(summary.monthlyNgn)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F2F2F7]">
              <dt className="text-[#555562]">Dynamic Weight Processing Charge</dt>
              <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                {formatUsdExact(summary.weightUsd)} / {formatNgnExact(summary.weightNgn)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F2F2F7]">
              <dt className="text-[#555562]">Fixed Platform Service Fee</dt>
              <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                {formatUsdExact(summary.serviceFeeUsd)} / {formatNgnExact(summary.serviceFeeNgn)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 pt-3.5 border-t border-[#EAEAF0] flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-semibold text-[#202020]">
              Total Live Checkout Amount Due
            </span>
            <span className="font-mono text-[16px] font-semibold text-[#8E60FF] tabular-nums text-right">
              {formatUsdExact(summary.totalUsd)} / {formatNgnExact(summary.totalNgn)}
            </span>
          </div>
        </div>
      </section>

      {/* Full Written Pricing Comparison Table */}
      <section className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAEAF0]">
          <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
            Complete Tier Pricing Table
          </h2>
          <p className="text-[12.5px] text-[#777777] mt-0.5">
            Side-by-side written breakdown of all SpaciMore operational preference tiers
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Tier Name</th>
                <th className="py-3 px-4 text-right">Monthly (USD)</th>
                <th className="py-3 px-4 text-right">Monthly (NGN)</th>
                <th className="py-3 px-4 text-right">Variable / Kg</th>
                <th className="py-3 px-4">Billing Structure</th>
                <th className="py-3 px-5">Operational Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {tiers.map((t) => (
                <tr key={t.id} className="hover:bg-[#FAF8FF]/70">
                  <td className="py-3 px-5">
                    <div className="font-semibold text-[#202020]">{t.name}</div>
                    <div className="text-[11.5px] text-[#777777]">{t.subtitle}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#202020]">
                    {formatUsdExact(t.monthlyUsd)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#202020]">
                    {formatNgnExact(t.monthlyUsd * globalRate)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#555562]">
                    {t.weightFeePerKgUsd > 0
                      ? `${formatUsdExact(t.weightFeePerKgUsd)} / ${formatNgnExact(
                          t.weightFeePerKgUsd * globalRate
                        )}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-[#555562]">{t.billingLabel}</td>
                  <td className="py-3 px-5 text-[#555562] max-w-sm">{t.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
