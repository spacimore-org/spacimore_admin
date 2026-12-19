import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Package,
  Search,
  X,
  XCircle,
} from 'lucide-react';

/* Zero-pill semantic status text paired with a clear functional icon for color-blind accessibility */
export const StatusLabel: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  let color = 'text-[#555562]';
  let Icon = Clock;

  if (
    s.includes('active') ||
    s.includes('verified') ||
    s.includes('approved') ||
    s.includes('paid') ||
    s.includes('available') ||
    s.includes('completed') ||
    s.includes('matched') ||
    s.includes('released') ||
    s.includes('resolved') ||
    s.includes('optimal') ||
    s.includes('in storage') ||
    s.includes('confirmed')
  ) {
    color = 'text-[#16A36A]';
    Icon = CheckCircle2;
  } else if (
    s.includes('pending') ||
    s.includes('review') ||
    s.includes('awaiting') ||
    s.includes('partial') ||
    s.includes('requested') ||
    s.includes('scheduled') ||
    s.includes('progress') ||
    s.includes('investigating') ||
    s.includes('fragile') ||
    s.includes('sealed') ||
    s.includes('medium') ||
    s.includes('docs')
  ) {
    color = 'text-[#B97812]';
    Icon = Clock;
  } else if (
    s.includes('reject') ||
    s.includes('suspend') ||
    s.includes('overdue') ||
    s.includes('cancel') ||
    s.includes('unavailable') ||
    s.includes('escalated') ||
    s.includes('inspection') ||
    s.includes('high') ||
    s.includes('action')
  ) {
    color = 'text-[#E05252]';
    Icon = XCircle;
  } else if (s.includes('occupied')) {
    color = 'text-[#6A45CC]';
    Icon = Info;
  } else if (s.includes('new')) {
    color = 'text-[#8E60FF]';
    Icon = AlertCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel = 'Storage Space',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F1EBFF] to-[#E8E9F3] text-[#6E56B5] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-7 h-7 mb-1.5 opacity-80" aria-hidden="true" />
        <span className="text-xs font-medium text-center truncate max-w-full">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtext,
  delta,
  deltaTone = 'neutral',
  icon,
  onClick,
}) => {
  const deltaColor =
    deltaTone === 'positive'
      ? 'text-[#16A36A]'
      : deltaTone === 'negative'
      ? 'text-[#E05252]'
      : 'text-[#777777]';

  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full bg-white border border-[#EAEAF0] rounded-xl p-4 flex flex-col gap-3 transition-colors duration-150 ${
        onClick ? 'hover:border-[#C7B2FF] cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[12.5px] font-medium text-[#777777] leading-snug">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-[#F1EBFF] text-[#8E60FF] flex items-center justify-center shrink-0">
          {icon}
        </div>
      </div>
      <div>
        <div className="font-display text-[24px] font-semibold tracking-tight text-[#202020] tabular-nums leading-none">
          {value}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[#777777] truncate">{subtext}</span>
          {delta && <span className={`font-medium tabular-nums shrink-0 ${deltaColor}`}>{delta}</span>}
        </div>
      </div>
    </Wrapper>
  );
};

interface PageHeaderProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
    <div className="min-w-0">
      <h1 className="font-display text-[22px] sm:text-[24px] font-semibold tracking-tight text-[#202020]">
        {title}
      </h1>
      <p className="text-[13.5px] text-[#777777] mt-1 max-w-2xl">{description}</p>
    </div>
    {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
  </div>
);

interface TabsProps<T extends string> {
  items: readonly { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: NoInfer<T>) => void;
}

export function SegmentedTabs<const T extends string>({ items, active, onChange }: TabsProps<T>) {
  return (
    <div
      className="flex items-center gap-1 p-1 bg-[#F0F1F6] rounded-lg overflow-x-auto max-w-full min-w-0"
      role="tablist"
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              isActive
                ? 'bg-white text-[#202020] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[#666675] hover:text-[#202020]'
            }`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className={`tabular-nums text-[11px] ${isActive ? 'text-[#8E60FF]' : 'text-[#888896]'}`}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
}) => (
  <div className={`relative ${className}`}>
    <Search className="w-4 h-4 text-[#888896] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full h-9 pl-9 pr-8 text-[13px] bg-white border border-[#EAEAF0] rounded-lg text-[#202020] placeholder:text-[#9999A6] hover:border-[#D4D4E0] focus:border-[#8E60FF] transition-colors outline-none"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#888896] hover:text-[#202020]"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="py-14 px-6 flex flex-col items-center justify-center text-center bg-white">
    <div className="w-11 h-11 rounded-xl bg-[#F1EBFF] text-[#8E60FF] flex items-center justify-center mb-3">
      <Package className="w-5 h-5" />
    </div>
    <h3 className="font-display text-[15px] font-semibold text-[#202020]">{title}</h3>
    <p className="text-[13px] text-[#777777] mt-1 max-w-md">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 px-4 py-2 text-[13px] font-medium text-white bg-[#8E60FF] hover:bg-[#7847F5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181822]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] flex flex-col bg-white border border-[#EAEAF0] rounded-xl shadow-[0_20px_50px_rgba(24,24,34,0.16)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#EAEAF0]">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-semibold text-[#202020]">{title}</h2>
            {subtitle && <p className="text-[12.5px] text-[#777777] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#777777] hover:bg-[#F3F3F8] hover:text-[#202020] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export interface ToastItem {
  id: string;
  title: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
}

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const iconColor =
          t.tone === 'error'
            ? 'text-[#E05252]'
            : t.tone === 'warning'
            ? 'text-[#F2A93B]'
            : t.tone === 'info'
            ? 'text-[#8E60FF]'
            : 'text-[#16A36A]';
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center justify-between gap-3 bg-white border border-[#EAEAF0] rounded-lg px-4 py-3 shadow-[0_8px_24px_rgba(24,24,34,0.12)]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${iconColor}`} />
              <span className="text-[13px] font-medium text-[#202020] leading-snug">{t.title}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-[#888896] hover:text-[#202020] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
