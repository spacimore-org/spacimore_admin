import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  ClipboardList,
  CreditCard,
  PackageCheck,
  Store,
  Wallet,
  Warehouse,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BOOKING_TRENDS, MONTHLY_REVENUE } from '../../data/mockData';
import {
  ActivityEvent,
  CurrencyCode,
  Merchant,
  NavId,
  Provider,
  RetrievalRequest,
  StorageBooking,
  StorageRequest,
  StorageSpace,
  TransactionRecord,
} from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { MetricCard, PageHeader, SegmentedTabs, StatusLabel } from '../ui/Primitives';

interface DashboardOverviewProps {
  currency: CurrencyCode;
  exchangeRateNgnPerUsd: number;
  merchants: Merchant[];
  providers: Provider[];
  spaces: StorageSpace[];
  requests: StorageRequest[];
  bookings: StorageBooking[];
  transactions: TransactionRecord[];
  retrievals: RetrievalRequest[];
  activities: ActivityEvent[];
  onNavigate: (nav: NavId, entityId?: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  currency,
  exchangeRateNgnPerUsd,
  merchants,
  providers,
  spaces,
  requests,
  bookings,
  transactions,
  retrievals,
  activities,
  onNavigate,
}) => {
  const [trendRange, setTrendRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  const availableSpacesCount = spaces.filter(
    (s) => s.availability === 'Available' || s.availability === 'Partially Occupied'
  ).length;
  const pendingRequestsCount = requests.filter(
    (r) => r.status === 'New' || r.status === 'Under Review' || r.status === 'Approved for Matching'
  ).length;
  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'In Storage' || b.status === 'Confirmed' || b.status === 'Retrieval Scheduled'
  ).length;
  const totalRevenue = transactions
    .filter((t) => t.type !== 'Refund' && t.type !== 'Provider Payout' && t.status === 'Paid')
    .reduce((sum, t) => sum + t.grossAmount, 0) + 32400; // Includes prior settled ledger
  const pendingPayments = transactions
    .filter((t) => t.status === 'Pending' || t.status === 'Overdue')
    .reduce((sum, t) => sum + t.grossAmount, 0);
  const openRetrievals = retrievals.filter(
    (r) => r.status === 'Requested' || r.status === 'Scheduled' || r.status === 'In Progress'
  ).length;

  const distributionData = useMemo(() => {
    const available = spaces.filter((s) => s.verification === 'Approved' && s.availability === 'Available').length;
    const occupied = spaces.filter(
      (s) =>
        s.verification === 'Approved' &&
        (s.availability === 'Occupied' || s.availability === 'Partially Occupied')
    ).length;
    const pending = spaces.filter((s) => s.verification === 'Pending Approval').length;
    const unavailable = spaces.filter((s) => s.availability === 'Unavailable').length;
    return [
      { name: 'Available', value: available, color: '#16A36A' },
      { name: 'Occupied / Partial', value: occupied, color: '#8E60FF' },
      { name: 'Pending Approval', value: pending, color: '#F2A93B' },
      { name: 'Unavailable', value: unavailable, color: '#D0D1DC' },
    ].filter((d) => d.value > 0);
  }, [spaces]);

  const merchantMap = useMemo(
    () => Object.fromEntries(merchants.map((m) => [m.id, m.businessName])),
    [merchants]
  );

  const revenueChartData = useMemo(
    () =>
      MONTHLY_REVENUE.map((item) => ({
        month: item.month,
        revenue: Math.round(
          item.revenue *
            (currency === 'NGN' ? exchangeRateNgnPerUsd : currency === 'GBP' ? 0.79 : 1)
        ),
      })),
    [currency, exchangeRateNgnPerUsd]
  );

  const trendData = BOOKING_TRENDS[trendRange];

  return (
    <div>
      <PageHeader
        title="Dashboard Overview"
        description="Monitor merchants, verified storage providers, capacity availability, and active booking coordination across SpaciMore."
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('tiers')}
              className="px-4 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Preference Tiers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('matching')}
              className="px-4 py-2 text-[13px] font-medium text-[#202020] bg-white border border-[#EAEAF0] hover:border-[#C7B2FF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Space Matching
            </button>
            <button
              type="button"
              onClick={() => onNavigate('spaces', 'add')}
              className="px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Add Storage Space
            </button>
          </>
        }
      />

      {/* 8 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Total Merchants"
          value={merchants.length}
          subtext={`${merchants.filter((m) => m.status === 'Active').length} active accounts`}
          delta="+14.2%"
          deltaTone="positive"
          icon={<Store className="w-4 h-4" />}
          onClick={() => onNavigate('merchants')}
        />
        <MetricCard
          label="Registered Storage Providers"
          value={providers.length}
          subtext={`${providers.filter((p) => p.verificationStatus === 'Verified').length} verified partners`}
          delta="+2 this month"
          deltaTone="positive"
          icon={<Building2 className="w-4 h-4" />}
          onClick={() => onNavigate('providers')}
        />
        <MetricCard
          label="Available Storage Spaces"
          value={availableSpacesCount}
          subtext={`${spaces.reduce((s, sp) => s + sp.availableCapacitySqm, 0).toLocaleString()} sqm open`}
          delta={`${spaces.filter((s) => s.verification === 'Pending Approval').length} pending`}
          deltaTone="neutral"
          icon={<Warehouse className="w-4 h-4" />}
          onClick={() => onNavigate('spaces')}
        />
        <MetricCard
          label="Pending Storage Requests"
          value={pendingRequestsCount}
          subtext="Awaiting review or match"
          delta="+3 today"
          deltaTone="negative"
          icon={<ClipboardList className="w-4 h-4" />}
          onClick={() => onNavigate('requests')}
        />
        <MetricCard
          label="Active Storage Bookings"
          value={activeBookingsCount}
          subtext={`${bookings.reduce((s, b) => (b.status === 'In Storage' ? s + b.allocatedSqm : s), 0)} sqm occupied`}
          delta="+8.4%"
          deltaTone="positive"
          icon={<CalendarCheck2 className="w-4 h-4" />}
          onClick={() => onNavigate('bookings')}
        />
        <MetricCard
          label="Total Storage Revenue"
          value={formatMoney(totalRevenue, currency, currency === 'NGN')}
          subtext="Settled booking volume"
          delta="+18.6%"
          deltaTone="positive"
          icon={<Wallet className="w-4 h-4" />}
          onClick={() => onNavigate('revenue')}
        />
        <MetricCard
          label="Pending Payments"
          value={formatMoney(pendingPayments, currency, currency === 'NGN')}
          subtext={`${transactions.filter((t) => t.status === 'Overdue').length} overdue invoice`}
          delta="Action due"
          deltaTone="negative"
          icon={<CreditCard className="w-4 h-4" />}
          onClick={() => onNavigate('payments')}
        />
        <MetricCard
          label="Retrieval Requests"
          value={openRetrievals}
          subtext="Scheduled & pending pickups"
          delta="2 this week"
          deltaTone="neutral"
          icon={<PackageCheck className="w-4 h-4" />}
          onClick={() => onNavigate('retrievals')}
        />
      </div>

      {/* Charts Row: Booking Analytics + Storage Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="xl:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
                Storage Booking Analytics
              </h2>
              <p className="text-[12.5px] text-[#777777]">
                Comparison of submitted requests against confirmed bookings
              </p>
            </div>
            <SegmentedTabs
              active={trendRange}
              onChange={setTrendRange}
              items={[
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ]}
            />
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEFF5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#777777', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#777777', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EAEAF0',
                    borderRadius: 10,
                    fontSize: 12,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="requests"
                  name="Requests"
                  stroke="#C9B8FF"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#C9B8FF' }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="bookings"
                  name="Bookings"
                  stroke="#8E60FF"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#8E60FF' }}
                  activeDot={{ r: 5.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 text-[12px] text-[#666675]">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-[3px] rounded bg-[#8E60FF]" />
              Confirmed Bookings
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-[3px] rounded bg-[#C9B8FF]" />
              Storage Requests
            </span>
          </div>
        </div>

        {/* Storage Space Distribution Donut */}
        <div className="bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
              Storage Space Distribution
            </h2>
            <p className="text-[12.5px] text-[#777777]">Breakdown across {spaces.length} listed facilities</p>
          </div>
          <div className="h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {distributionData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EAEAF0',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-auto space-y-2 pt-2 border-t border-[#F2F2F7]">
            {distributionData.map((item) => (
              <li key={item.name} className="flex items-center justify-between text-[12.5px]">
                <span className="flex items-center gap-2 text-[#555562]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-medium text-[#202020] tabular-nums">{item.value} spaces</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Revenue Analytics + Recent Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="xl:col-span-2 bg-white border border-[#EAEAF0] rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
                Revenue Analytics
              </h2>
              <p className="text-[12.5px] text-[#777777]">Monthly gross booking revenue</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revenue')}
              className="text-[12.5px] font-medium text-[#8E60FF] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Full Report</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEFF5" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#777777', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#777777', fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) =>
                    val >= 1_000_000
                      ? `${(val / 1_000_000).toFixed(1)}M`
                      : val >= 1000
                      ? `${Math.round(val / 1000)}k`
                      : String(val)
                  }
                />
                <Tooltip
                  formatter={(value: unknown) => [
                    Number(value).toLocaleString(),
                    `Revenue (${currency})`,
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EAEAF0',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="revenue" fill="#8E60FF" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white border border-[#EAEAF0] rounded-xl p-5 flex flex-col">
          <h2 className="font-display text-[15.5px] font-semibold text-[#202020] mb-1">
            Recent Activities
          </h2>
          <p className="text-[12.5px] text-[#777777] mb-4">Latest marketplace operational updates</p>
          <ul className="divide-y divide-[#F2F2F7] flex-1">
            {activities.slice(0, 6).map((act) => (
              <li key={act.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(act.targetNav, act.targetId)}
                  className="w-full text-left py-2.5 first:pt-0 hover:bg-[#FAF8FF] rounded-md px-1.5 -mx-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#202020] leading-snug">
                      {act.title}
                    </span>
                    <span className="text-[11px] text-[#888896] whitespace-nowrap shrink-0">
                      {act.timestamp}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#777777] mt-0.5 line-clamp-1">{act.detail}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Storage Requests Table */}
      <div className="bg-white border border-[#EAEAF0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAEAF0] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15.5px] font-semibold text-[#202020]">
              Recent Storage Requests
            </h2>
            <p className="text-[12.5px] text-[#777777]">
              Incoming capacity submissions requiring review or space matching
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="text-[12.5px] font-medium text-[#8E60FF] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#EAEAF0] bg-[#FAFBFD] text-[12px] font-medium text-[#777777]">
                <th className="py-3 px-5">Request ID</th>
                <th className="py-3 px-4">Merchant</th>
                <th className="py-3 px-4">Product Category</th>
                <th className="py-3 px-4 text-right">Capacity</th>
                <th className="py-3 px-4">Preferred Location</th>
                <th className="py-3 px-4">Request Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F6] text-[13px]">
              {requests.slice(0, 6).map((req) => (
                <tr key={req.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                  <td className="py-3 px-5 font-mono text-[12.5px] font-medium text-[#202020] tabular-nums">
                    {req.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#202020]">
                    {merchantMap[req.merchantId] ?? req.merchantId}
                  </td>
                  <td className="py-3 px-4 text-[#555562]">{req.productCategory}</td>
                  <td className="py-3 px-4 text-right text-[#202020] tabular-nums">
                    {req.requiredCapacitySqm} sqm
                  </td>
                  <td className="py-3 px-4 text-[#555562]">{req.preferredLocation}</td>
                  <td className="py-3 px-4 text-[#777777] tabular-nums">
                    {formatDate(req.submittedAt)}
                  </td>
                  <td className="py-3 px-4">
                    <StatusLabel status={req.status} />
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onNavigate('requests', req.id)}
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
      </div>
    </div>
  );
};
