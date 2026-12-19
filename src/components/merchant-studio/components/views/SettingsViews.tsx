import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Mail, Phone } from 'lucide-react';
import { STORAGE_PACKAGE_TIERS } from '../../data/mockData';
import { CurrencyCode, PlatformSettings } from '../../types';
import { PageHeader } from '../ui/Primitives';
import { PricingTable } from './PricingTable';

export const PlatformSettingsView: React.FC<{
  settings: PlatformSettings;
  onSave: (s: PlatformSettings) => void;
}> = ({ settings, onSave }) => {
  const [draft, setDraft] = useState(settings);
  const [previousSettings, setPreviousSettings] = useState(settings);

  if (settings !== previousSettings) {
    setPreviousSettings(settings);
    setDraft(settings);
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Platform Settings"
        description="Configure operational defaults, verification rules, and marketplace contact information."
      />
      <form
        className="bg-white border border-[#EAEAF0] rounded-xl p-6 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Platform Name
            <input
              value={draft.platformName}
              onChange={(e) => setDraft({ ...draft, platformName: e.target.value })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Display Currency
            <select
              value={draft.defaultCurrency}
              onChange={(e) => setDraft({ ...draft, defaultCurrency: e.target.value as CurrencyCode })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="NGN">NGN (₦) — Nigerian Naira</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Global Exchange Rate (₦ / $1 USD)
            <input
              type="number"
              min={1}
              step="10"
              value={draft.exchangeRateNgnPerUsd}
              onChange={(e) => {
                const next = Number(e.target.value);
                setDraft({
                  ...draft,
                  exchangeRateNgnPerUsd: Number.isFinite(next) && next > 0 ? next : 1,
                });
              }}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] font-mono tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Operations Support Email
            <input
              type="email"
              value={draft.supportEmail}
              onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Operations Phone
            <input
              value={draft.supportPhone}
              onChange={(e) => setDraft({ ...draft, supportPhone: e.target.value })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-[#F0F0F5] space-y-3">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-[13.5px] font-medium text-[#202020]">Require dual verification for providers</div>
              <div className="text-[12px] text-[#777777]">Both ID document and property authorization must be verified before publishing listings.</div>
            </div>
            <input
              type="checkbox"
              checked={draft.requireDualVerification}
              onChange={(e) => setDraft({ ...draft, requireDualVerification: e.target.checked })}
              className="mt-1 accent-[#8E60FF] w-4 h-4 shrink-0"
            />
          </label>
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-[13.5px] font-medium text-[#202020]">Automatic compatibility ranking</div>
              <div className="text-[12px] text-[#777777]">Score candidate facilities inside Space Matching by location, capacity, and budget fit.</div>
            </div>
            <input
              type="checkbox"
              checked={draft.autoMatchSuggestions}
              onChange={(e) => setDraft({ ...draft, autoMatchSuggestions: e.target.checked })}
              className="mt-1 accent-[#8E60FF] w-4 h-4 shrink-0"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export const PricingSettingsView: React.FC<{
  settings: PlatformSettings;
  onSave: (s: PlatformSettings) => void;
}> = ({ settings, onSave }) => {
  const [draft, setDraft] = useState(settings);
  const [previousSettings, setPreviousSettings] = useState(settings);

  if (settings !== previousSettings) {
    setPreviousSettings(settings);
    setDraft(settings);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Packages & Pricing"
        description="Official SpaciMore operational preference tiers, dynamic SFS weight processing rates, exchange rate baseline, and commission rules."
      />

      <PricingTable
        tiers={STORAGE_PACKAGE_TIERS}
        exchangeRateNgnPerUsd={draft.exchangeRateNgnPerUsd}
        fixedServiceFeeNgn={draft.fixedServiceFeeNgn}
        compact={false}
        showCalculator={true}
      />

      <form
        className="bg-white border border-[#EAEAF0] rounded-xl p-6 space-y-5 max-w-4xl"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
      >
        <div>
          <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
            Baseline Rate &amp; Commission Parameters
          </h2>
          <p className="text-[12.5px] text-[#777777] mt-0.5">
            Changes update the pricing table above and live inbound estimator immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Global Exchange Rate (₦ / $1 USD)
            <input
              type="number"
              min={1}
              step="10"
              value={draft.exchangeRateNgnPerUsd}
              onChange={(e) => {
                const next = Number(e.target.value);
                setDraft({
                  ...draft,
                  exchangeRateNgnPerUsd: Number.isFinite(next) && next > 0 ? next : 1,
                });
              }}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] font-mono tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Fixed Platform Service Fee (₦ NGN)
            <input
              type="number"
              min={0}
              step="10"
              value={draft.fixedServiceFeeNgn}
              onChange={(e) =>
                setDraft({ ...draft, fixedServiceFeeNgn: Math.max(0, Number(e.target.value)) })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] font-mono tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Display Currency
            <select
              value={draft.defaultCurrency}
              onChange={(e) => setDraft({ ...draft, defaultCurrency: e.target.value as CurrencyCode })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] outline-none focus:border-[#8E60FF]"
            >
              <option value="USD">USD ($)</option>
              <option value="NGN">NGN (₦)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Provider Commission (%)
            <input
              type="number"
              step="0.5"
              value={draft.providerCommissionPct}
              onChange={(e) => setDraft({ ...draft, providerCommissionPct: Number(e.target.value) })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Merchant Service Fee (%)
            <input
              type="number"
              step="0.5"
              value={draft.merchantCommissionPct}
              onChange={(e) => setDraft({ ...draft, merchantCommissionPct: Number(e.target.value) })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Goods Insurance Fee (%)
            <input
              type="number"
              step="0.1"
              value={draft.insuranceFeePct}
              onChange={(e) => setDraft({ ...draft, insuranceFeePct: Number(e.target.value) })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Minimum Booking Duration (Days)
            <input
              type="number"
              value={draft.minBookingDays}
              onChange={(e) => setDraft({ ...draft, minBookingDays: Number(e.target.value) })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
          <label className="block text-[12.5px] font-medium text-[#444450]">
            Retrieval Handling Fee (USD base)
            <input
              type="number"
              value={draft.retrievalHandlingFee}
              onChange={(e) => setDraft({ ...draft, retrievalHandlingFee: Number(e.target.value) })}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
          >
            Save Pricing Rules
          </button>
        </div>
      </form>
    </div>
  );
};

export const NotificationsSettingsView: React.FC<{
  settings: PlatformSettings;
  onSave: (s: PlatformSettings) => void;
}> = ({ settings, onSave }) => {
  const [draft, setDraft] = useState(settings);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Notifications"
        description="Choose how operations staff are alerted on new requests, verification uploads, and overdue invoices."
      />
      <form
        className="bg-white border border-[#EAEAF0] rounded-xl p-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
      >
        <label className="flex items-start justify-between gap-4 py-2 border-b border-[#F1F1F6] cursor-pointer">
          <div>
            <div className="text-[13.5px] font-medium text-[#202020]">Email operational digests</div>
            <div className="text-[12px] text-[#777777]">Send summary alerts for new storage requests and provider applications.</div>
          </div>
          <input
            type="checkbox"
            checked={draft.emailAlertsEnabled}
            onChange={(e) => setDraft({ ...draft, emailAlertsEnabled: e.target.checked })}
            className="mt-1 accent-[#8E60FF] w-4 h-4 shrink-0"
          />
        </label>
        <label className="flex items-start justify-between gap-4 py-2 border-b border-[#F1F1F6] cursor-pointer">
          <div>
            <div className="text-[13.5px] font-medium text-[#202020]">SMS escalation alerts</div>
            <div className="text-[12px] text-[#777777]">Notify on-call staff immediately for high-priority disputes or missed retrievals.</div>
          </div>
          <input
            type="checkbox"
            checked={draft.smsAlertsEnabled}
            onChange={(e) => setDraft({ ...draft, smsAlertsEnabled: e.target.checked })}
            className="mt-1 accent-[#8E60FF] w-4 h-4 shrink-0"
          />
        </label>
        <label className="block text-[12.5px] font-medium text-[#444450] pt-1 max-w-xs">
          Dispute Escalation Window (Hours)
          <input
            type="number"
            value={draft.disputeEscalationHours}
            onChange={(e) => setDraft({ ...draft, disputeEscalationHours: Number(e.target.value) })}
            className="mt-1 w-full h-9 px-3 rounded-lg border border-[#EAEAF0] text-[13px] tabular-nums outline-none focus:border-[#8E60FF]"
          />
        </label>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
};

export const SupportHelpView: React.FC<{
  settings: PlatformSettings;
}> = ({ settings }) => {
  const guides = [
    {
      title: 'Verifying a new storage provider',
      body: 'Confirm government ID, business registration (where applicable), and property authorization documents inside Storage Providers before approving their listings.',
    },
    {
      title: 'Adding spaces on behalf of providers',
      body: 'Use Add New Storage Space in Storage Spaces and choose Admin Added on Behalf to publish verified partner inventory immediately.',
    },
    {
      title: 'Matching merchants to optimal facilities',
      body: 'Open Space Matching from any approved request to compare capacity fit, hub proximity, conditions, and budget before clicking Assign & Book.',
    },
    {
      title: 'Handling retrieval & exit sign-offs',
      body: 'Coordinate courier pickup windows in Retrieval Requests and move tickets from Requested to Scheduled, In Progress, and Released upon handover.',
    },
  ];

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Help & Support"
        description="Operational playbooks and internal escalation contacts for the SpaciMore Merchant Studio team."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {guides.map((g) => (
          <div key={g.title} className="bg-white border border-[#EAEAF0] rounded-xl p-5">
            <div className="flex items-center gap-2 text-[#8E60FF] mb-2">
              <BookOpen className="w-4 h-4 shrink-0" />
              <h3 className="font-display text-[14.5px] font-semibold text-[#202020]">{g.title}</h3>
            </div>
            <p className="text-[13px] text-[#555562] leading-relaxed">{g.body}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-[#202020]">
            Operations Support Desk
          </h3>
          <p className="text-[13px] text-[#777777] mt-0.5">
            Frontend demonstration environment · all actions update local interface state only.
          </p>
        </div>
        <div className="flex flex-col gap-1.5 text-[13px] text-[#444450] shrink-0">
          <span className="inline-flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#8E60FF]" /> {settings.supportEmail}
          </span>
          <span className="inline-flex items-center gap-2 tabular-nums">
            <Phone className="w-4 h-4 text-[#8E60FF]" /> {settings.supportPhone}
          </span>
          <span className="inline-flex items-center gap-2 text-[#16A36A] text-[12px] font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Interactive demo data active
          </span>
        </div>
      </div>
    </div>
  );
};
