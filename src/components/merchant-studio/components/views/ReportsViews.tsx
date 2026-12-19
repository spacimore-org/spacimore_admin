import React, { useMemo } from 'react';
import { Award, BarChart3, Download, Star, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BOOKING_TRENDS, CATEGORY_DEMAND, MONTHLY_REVENUE } from '../../data/mockData';
import { CurrencyCode, Provider, StorageBooking, StorageSpace } from '../../types';
import { BASE_NGN_PER_USD, exportCsv, formatMoney } from '../../utils/format';
import { MetricCard, PageHeader, StatusLabel } from '../ui/Primitives';

export const AnalyticsReportView: React.FC<{
  currency: CurrencyCode;
  spaces: StorageSpace[];
  bookings: StorageBooking[];
}> = ({ currency, spaces, bookings }) => {
  const totalSqm = spaces.reduce((s, sp) => s + sp.totalCapacitySqm, 0);
  const availSqm = spaces.reduce((s, sp) => s + sp.availableCapacitySqm, 0);
  const utilPct = Math.round(((totalSqm - availSqm) / Math.max(1, totalSqm)) * 100);

  return (
    <div>
      <PageHeader
        title="Business Analytics"
        description="Executive view of marketplace growth, utilization rates, and request-to-booking conversion velocity."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <MetricCard label="Network Utilization" value={`${utilPct}%`} subtext={`${totalSqm - availSqm} / ${totalSqm} sqm booked`} delta="+6.2%" deltaTone="positive" icon={<BarChart3 className="w-4 h-4" />} />
        <MetricCard label="Conversion Rate" value="74.2%" subtext="Approved request to booking" delta="+3.8%" deltaTone="positive" icon={<TrendingUp className="w-4 h-4" />} />
        <MetricCard label="Avg Booking Duration" value="3.6 mo" subtext="Active merchant cohorts" icon={<Users className="w-4 h-4" />} />
        <MetricCard
          label="Avg Monthly Ticket"
          value={formatMoney(
            Math.round(bookings.reduce((s, b) => s + b.monthlyRate, 0) / Math.max(1, bookings.length)),
            currency
          )}
          subtext="Per active contract"
          icon={<Award className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
          <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1">
            6-Month Request & Booking Funnel
          </h2>
          <p className="text-[12.5px] text-[#777777] mb-4">Cumulative monthly marketplace demand</p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={BOOKING_TRENDS.monthly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEFF5" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #EAEAF0', fontSize: 12 }} />
                <Area type="monotone" dataKey="requests" stroke="#C7B2FF" fill="#F1EBFF" strokeWidth={2} name="Requests" />
                <Area type="monotone" dataKey="bookings" stroke="#8E60FF" fill="#8E60FF" fillOpacity={0.18} strokeWidth={2.5} name="Bookings" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
          <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1">
            Utilization by Storage Category
          </h2>
          <p className="text-[12.5px] text-[#777777] mb-4">Share of listed capacity currently leased</p>
          <div className="space-y-4 mt-2">
            {CATEGORY_DEMAND.map((row) => (
              <div key={row.category}>
                <div className="flex items-center justify-between text-[13px] mb-1">
                  <span className="font-medium text-[#202020]">{row.category}</span>
                  <span className="text-[#555562] tabular-nums">
                    {row.utilization}% · {row.bookings} bookings
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EFEFF5] overflow-hidden">
                  <div className="h-full rounded-full bg-[#8E60FF]" style={{ width: `${row.utilization}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RevenueReportView: React.FC<{
  currency: CurrencyCode;
  exchangeRateNgnPerUsd?: number;
}> = ({ currency, exchangeRateNgnPerUsd = BASE_NGN_PER_USD }) => {
  const factor = currency === 'NGN' ? exchangeRateNgnPerUsd : currency === 'GBP' ? 0.79 : 1;
  const chartData = useMemo(
    () =>
      MONTHLY_REVENUE.map((r) => ({
        month: r.month,
        revenue: Math.round(r.revenue * factor),
        commission: Math.round(r.commission * factor),
      })),
    [factor]
  );

  return (
    <div>
      <PageHeader
        title="Revenue Reports"
        description="Monthly gross booking volume alongside SpaciMore platform commission earnings."
        actions={
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'spacimore-revenue-report.csv',
                ['Month', `Gross Revenue (${currency})`, `Commission (${currency})`],
                chartData.map((r) => [r.month, r.revenue, r.commission])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV</span>
          </button>
        }
      />

      <div className="bg-white border border-[#EAEAF0] rounded-xl p-5 mb-5">
        <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-4">
          Gross Volume vs. Platform Commission
        </h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFEFF5" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#777777', fontSize: 11.5 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #EAEAF0', fontSize: 12 }} />
              <Bar dataKey="revenue" name={`Gross Revenue (${currency})`} fill="#8E60FF" radius={[5, 5, 0, 0]} maxBarSize={40} />
              <Bar dataKey="commission" name={`Commission (${currency})`} fill="#C9B8FF" radius={[5, 5, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
              <th className="py-3 px-5">Month</th>
              <th className="py-3 px-4 text-right">Gross Volume</th>
              <th className="py-3 px-4 text-right">Platform Commission (12%)</th>
              <th className="py-3 px-5 text-right">Provider Payouts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F1F6] text-[13px] tabular-nums">
            {MONTHLY_REVENUE.map((row) => (
              <tr key={row.month} className="hover:bg-[#FAF8FF]/70">
                <td className="py-3 px-5 font-medium text-[#202020]">{row.month} 2026</td>
                <td className="py-3 px-4 text-right">{formatMoney(row.revenue, currency, false, exchangeRateNgnPerUsd)}</td>
                <td className="py-3 px-4 text-right text-[#8E60FF] font-medium">
                  {formatMoney(row.commission, currency, false, exchangeRateNgnPerUsd)}
                </td>
                <td className="py-3 px-5 text-right text-[#555562]">
                  {formatMoney(row.revenue - row.commission, currency, false, exchangeRateNgnPerUsd)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const BookingReportView: React.FC = () => (
  <div>
    <PageHeader
      title="Booking Reports"
      description="Volume breakdowns by facility class and fulfillment turnaround across the marketplace."
    />
    <div className="bg-white border border-[#EAEAF0] rounded-xl p-5">
      <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-4">
        Booking Volume by Category
      </h2>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={CATEGORY_DEMAND} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EFEFF5" horizontal={false} />
            <XAxis type="number" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis dataKey="category" type="category" tick={{ fill: '#202020', fontSize: 12 }} axisLine={false} tickLine={false} width={130} />
            <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #EAEAF0', fontSize: 12 }} />
            <Bar dataKey="bookings" name="Bookings" fill="#8E60FF" radius={[0, 6, 6, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);

export const ProviderPerformanceView: React.FC<{
  currency: CurrencyCode;
  providers: Provider[];
}> = ({ currency, providers }) => {
  const ranked = [...providers].sort((a, b) => b.revenueGenerated - a.revenueGenerated);
  return (
    <div>
      <PageHeader
        title="Provider Performance"
        description="Reliability, fulfillment accuracy, ratings, and revenue contribution per storage partner."
      />
      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr className="bg-[#FAFBFD] border-b border-[#EAEAF0] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Provider</th>
                <th className="py-3 px-4">Hub</th>
                <th className="py-3 px-4 text-right">Completed</th>
                <th className="py-3 px-4 text-right">Fulfillment %</th>
                <th className="py-3 px-4 text-right">Rating</th>
                <th className="py-3 px-4 text-right">Revenue Generated</th>
                <th className="py-3 px-5">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {ranked.map((p) => {
                const rate = Math.round(
                  (p.completedBookings / Math.max(1, p.completedBookings + p.cancelledBookings)) * 100
                );
                return (
                  <tr key={p.id} className="hover:bg-[#FAF8FF]/70">
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#202020]">{p.businessName}</div>
                      <div className="text-[11.5px] text-[#777777]">{p.providerType}</div>
                    </td>
                    <td className="py-3 px-4 text-[#555562]">{p.city}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{p.completedBookings}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#16A36A]">{rate}%</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Star className="w-3.5 h-3.5 text-[#F2A93B] fill-[#F2A93B]" />
                        {p.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#202020]">
                      {formatMoney(p.revenueGenerated, currency)}
                    </td>
                    <td className="py-3 px-5"><StatusLabel status={p.verificationStatus} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
