import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2 } from 'lucide-react';
import { StoragePackageTier } from '../../types';
import { BASE_NGN_PER_USD, formatNgnExact, formatUsdExact } from '../../utils/format';

interface PricingTableProps {
  tiers: StoragePackageTier[];
  exchangeRateNgnPerUsd: number;
  fixedServiceFeeNgn: number;
  compact?: boolean;
  showCalculator?: boolean;
}

export const PricingTable: React.FC<PricingTableProps> = ({
  tiers,
  exchangeRateNgnPerUsd,
  fixedServiceFeeNgn,
  compact = false,
  showCalculator = true,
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

  return (
    <div className="space-y-5">
      {/* Main Pricing Table */}
      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAEAF0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-[#202020]">
              Operational Preference Tiers &amp; Pricing Table
            </h2>
            <p className="text-[12.5px] text-[#777777] mt-0.5">
              Global exchange rate: {formatNgnExact(globalRate)} / $1.00 USD · Fixed platform service fee: {formatNgnExact(fixedServiceFeeNgn)}
            </p>
          </div>
          <span className="text-[12px] font-medium text-[#8E60FF] tabular-nums whitespace-nowrap">
            {tiers.length} packages available
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Select</th>
                <th className="py-3 px-4">Package Tier</th>
                <th className="py-3 px-4 text-right">Monthly Fee (USD)</th>
                <th className="py-3 px-4 text-right">Monthly Fee (NGN)</th>
                <th className="py-3 px-4 text-right">Weight Fee / Kg</th>
                <th className="py-3 px-4">Billing Type</th>
                <th className="py-3 px-5">Written Scope &amp; Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px] align-top">
              {tiers.map((tier) => {
                const isSelected = tier.id === selectedTierId;
                const monthlyNgn = tier.monthlyUsd * globalRate;
                const kgNgn = tier.weightFeePerKgUsd * globalRate;
                return (
                  <tr
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#F6F2FF]' : 'hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <input
                        type="radio"
                        name="operational-tier"
                        checked={isSelected}
                        onChange={() => setSelectedTierId(tier.id)}
                        aria-label={`Select ${tier.name}`}
                        className="mt-0.5 w-4 h-4 accent-[#8E60FF] cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#202020]">{tier.name}</div>
                      <div className="text-[12px] text-[#777777] mt-0.5">{tier.subtitle}</div>
                      {!compact && (
                        <div className="text-[11.5px] text-[#8E60FF] mt-1 font-medium">
                          {tier.fulfillmentModel}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[13px] font-semibold text-[#202020] tabular-nums whitespace-nowrap">
                      {formatUsdExact(tier.monthlyUsd)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[13px] font-semibold text-[#202020] tabular-nums whitespace-nowrap">
                      {formatNgnExact(monthlyNgn)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                      {tier.weightFeePerKgUsd > 0 ? (
                        <div>
                          <div className="font-mono text-[12.5px] font-medium text-[#202020]">
                            + {formatUsdExact(tier.weightFeePerKgUsd)}
                          </div>
                          <div className="font-mono text-[11.5px] text-[#777777]">
                            {formatNgnExact(kgNgn)} / kg
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#888896]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#555562] whitespace-nowrap">
                      {tier.billingLabel}
                    </td>
                    <td className="py-3.5 px-5 text-[#555562] max-w-md">
                      <p className="leading-snug">{tier.description}</p>
                      {!compact && (
                        <ul className="mt-2 space-y-1 text-[12px] text-[#666675]">
                          {tier.includedFeatures.map((feat) => (
                            <li key={feat} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A] mt-0.5 shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Operational Tier Selector & Automated Inbound Summary */}
      {showCalculator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white border border-[#EAEAF0] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Calculator className="w-4 h-4 text-[#8E60FF]" />
              <h3 className="font-display text-[15px] font-semibold text-[#202020]">
                Interactive Inbound Cost Estimator
              </h3>
            </div>
            <p className="text-[12.5px] text-[#777777] mb-4">
              Select any operational tier and manually enter the product size / weight (kg). The per-kg rate updates automatically when the global exchange rate ({formatNgnExact(globalRate)} / $1 USD) changes.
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
                Global Rate / kg
                <div className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#EAEAF0] bg-[#F8F9FC] text-[13px] font-mono font-semibold tabular-nums text-[#202020] flex items-center">
                  {formatNgnExact(ratePerKgNgn)} / kg
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#F1F1F6] text-[12.5px] text-[#555562]">
              <span className="font-semibold text-[#202020]">{selectedTier.name}</span>:{' '}
              {selectedTier.description}
              <div className="mt-2 font-mono text-[12.5px] text-[#8E60FF] font-medium tabular-nums">
                {parsedWeight} kg × {formatNgnExact(ratePerKgNgn)} ({formatUsdExact(ratePerKgUsd)})/kg = Dynamic Weight Cost: {formatNgnExact(summary.weightNgn)} ({formatUsdExact(summary.weightUsd)})
              </div>
            </div>
          </div>

          {/* System Automated Inbound Summary */}
          <div className="lg:col-span-5 bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col">
            <h3 className="font-display text-[15px] font-semibold text-[#202020] mb-3">
              Automated Inbound Summary
            </h3>

            <dl className="space-y-2.5 text-[13px] flex-1">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F2F7]">
                <dt className="text-[#555562]">Monthly Storage Subscription Fee</dt>
                <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                  {formatUsdExact(summary.monthlyUsd)} / {formatNgnExact(summary.monthlyNgn)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F2F7]">
                <dt className="text-[#555562]">Dynamic Weight Processing Charge</dt>
                <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                  {formatUsdExact(summary.weightUsd)} / {formatNgnExact(summary.weightNgn)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F2F7]">
                <dt className="text-[#555562]">Fixed Platform Service Fee</dt>
                <dd className="font-mono font-medium text-[#202020] tabular-nums text-right">
                  {formatUsdExact(summary.serviceFeeUsd)} / {formatNgnExact(summary.serviceFeeNgn)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 pt-3.5 border-t border-[#EAEAF0] flex items-baseline justify-between gap-3">
              <span className="text-[12.5px] font-semibold text-[#202020]">
                Total Checkout Amount Due
              </span>
              <span className="font-mono text-[16px] font-semibold text-[#8E60FF] tabular-nums text-right">
                {formatUsdExact(summary.totalUsd)} / {formatNgnExact(summary.totalNgn)}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#888896]">
              Computed live using the global rate of {formatNgnExact(globalRate)} / $1 USD.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
