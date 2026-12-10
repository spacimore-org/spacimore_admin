'use client';

import { useState, useRef } from 'react';
import { formatAmount } from '@/lib/format-utils';

interface VendorEarningsRow {
  vendor_id: string;
  vendor_name: string;
  seller_type: string;
  total_earnings_kobo: number;
  item_count: number;
  first_order_date: string;
  last_order_date: string;
}

export default function VendorEarningsPage() {
  const [data, setData] = useState<VendorEarningsRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [vendorType, setVendorType] = useState<string>('all');
  const tableRef = useRef<HTMLTableElement>(null);
  const totalEarningsKobo = data.reduce((total, row) => total + Number(row.total_earnings_kobo), 0);
  const totalUnitsSold = data.reduce((total, row) => total + Number(row.item_count), 0);

  const fetchEarnings = async () => {
    setLoading(true);
    setError(null);
    setData([]);
    setHasGenerated(false);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      if (vendorType !== 'all') params.append('vendorType', vendorType);

      const res = await fetch(`/api/admin/vendor-earnings?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch: ${res.statusText}`);
      }
      const result = await res.json();
      setData(result.data || []);
      setHasGenerated(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load data';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!data.length) {
      alert('No data to export');
      return;
    }

    const headers = ['Vendor ID', 'Vendor Name', 'Seller Type', 'Total Earnings (NGN)', 'Units Sold', 'First Order', 'Last Order'];
    const rows = data.map((row) => [
      row.vendor_id,
      row.vendor_name,
      row.seller_type || 'Unavailable',
      (Number(row.total_earnings_kobo) / 100).toFixed(2),
      row.item_count,
      new Date(row.first_order_date).toLocaleDateString(),
      new Date(row.last_order_date).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map((row) =>
      row.map((cell) => {
        const value = String(cell ?? '');
        const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value;
        return safeValue.includes(',') || safeValue.includes('"') || safeValue.includes('\n')
          ? `"${safeValue.replace(/"/g, '""')}"`
          : safeValue;
      }).join(',')
    ).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vendor-earnings-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Finance / Vendor Earnings</p>
          <h1>Vendor earnings report</h1>
          <p className="page-description">View external vendors&apos; earnings after completed item returns. SpaciMore Official Store sales are excluded; these are not payouts.</p>
        </div>
        <span className="date-chip">{data.length} vendors</span>
      </div>

      <section className="filter-section">
        <div className="filter-group">
          <div>
            <label htmlFor="date-from">From date:</label>
            <input
              id="date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="date-to">To date:</label>
            <input
              id="date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="vendor-type">Vendor type:</label>
            <select
              id="vendor-type"
              value={vendorType}
              onChange={(e) => setVendorType(e.target.value)}
            >
              <option value="all">All types</option>
              <option value="individual">Individual</option>
              <option value="business">Business</option>
            </select>
          </div>
        </div>
        <div className="filter-actions">
          <button onClick={fetchEarnings} disabled={loading} className="btn-primary">
            {loading ? 'Loading...' : 'Generate Report'}
          </button>
          <button onClick={exportCSV} disabled={!data.length || loading} className="btn-secondary">
            Export CSV
          </button>
        </div>
      </section>

      <section aria-label="Filtered vendor earnings summary" className="metric-grid">
        <article className="metric-card">
          <h3>Total gross earnings</h3>
          <p className="metric-value">{hasGenerated ? formatAmount(totalEarningsKobo) : '—'}</p>
          <p className="metric-note">Filtered paid-order earnings; not settled payouts</p>
        </article>
        <article className="metric-card">
          <h3>Vendors</h3>
          <p className="metric-value">{hasGenerated ? data.length.toLocaleString() : '—'}</p>
          <p className="metric-note">Matching the generated report</p>
        </article>
        <article className="metric-card">
          <h3>Units sold</h3>
          <p className="metric-value">{hasGenerated ? totalUnitsSold.toLocaleString() : '—'}</p>
          <p className="metric-note">From successfully paid orders</p>
        </article>
      </section>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      <section className="panel collection-panel">
        <div className="table-scroll">
          <table ref={tableRef}>
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Type</th>
                <th>Total Earnings</th>
                <th>Items Sold</th>
                <th>Period</th>
              </tr>
            </thead>
            <tbody>
              {!data.length && !loading && (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    Click &ldquo;Generate Report&rdquo; to view vendor earnings.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="collection-message" colSpan={5}>
                    Loading...
                  </td>
                </tr>
              )}
              {data.map((row) => (
                <tr key={row.vendor_id}>
                  <td>
                    <div>
                      <strong>{row.vendor_name}</strong>
                      <small style={{ display: 'block', color: '#716b7d' }}>{row.vendor_id.slice(0, 8)}</small>
                    </div>
                  </td>
                  <td><span className={`user-status vendor-type-${row.seller_type.toLowerCase()}`}>{row.seller_type}</span></td>
                  <td><strong>{formatAmount(Number(row.total_earnings_kobo))}</strong></td>
                  <td>{row.item_count}</td>
                  <td>
                    <small style={{ display: 'block' }}>
                      {new Date(row.first_order_date).toLocaleDateString()} to {new Date(row.last_order_date).toLocaleDateString()}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.length > 0 && (
          <p className="order-queue-note">
            Showing earnings from {data.length} vendor{data.length !== 1 ? 's' : ''}. All figures are gross earnings, not settled payouts.
          </p>
        )}
      </section>
    </div>
  );
}
