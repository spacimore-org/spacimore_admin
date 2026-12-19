import { CurrencyCode } from '../types';

export const BASE_NGN_PER_USD = 1650;

let activeNgnPerUsd = BASE_NGN_PER_USD;

export function setGlobalNgnRate(rate: number): void {
  activeNgnPerUsd = Number.isFinite(rate) && rate > 0 ? rate : BASE_NGN_PER_USD;
}

export function getGlobalNgnRate(): number {
  return activeNgnPerUsd;
}

const CURRENCY_META: Record<CurrencyCode, { symbol: string; rate: number; locale: string }> = {
  USD: { symbol: '$', rate: 1, locale: 'en-US' },
  NGN: { symbol: '₦', rate: BASE_NGN_PER_USD, locale: 'en-NG' },
  GBP: { symbol: '£', rate: 0.79, locale: 'en-GB' },
};

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode = 'USD',
  compact = false,
  ngnPerUsd = activeNgnPerUsd
): string {
  const meta = CURRENCY_META[currency];
  const rate = currency === 'NGN' ? ngnPerUsd : meta.rate;
  const converted = Math.round(amountUsd * rate);
  if (compact && converted >= 1_000_000) {
    return `${meta.symbol}${(converted / 1_000_000).toFixed(1)}M`;
  }
  if (compact && converted >= 10_000) {
    return `${meta.symbol}${(converted / 1_000).toFixed(1)}k`;
  }
  return `${meta.symbol}${converted.toLocaleString(meta.locale)}`;
}

export function formatUsdExact(amountUsd: number): string {
  return `$${amountUsd.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNgnExact(amountNgn: number): string {
  return `₦${Math.round(amountNgn).toLocaleString('en-NG')}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}
