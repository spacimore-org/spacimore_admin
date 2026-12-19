import React from 'react';

interface LogoProps {
  collapsed?: boolean;
}

export const SpaciMoreLogo: React.FC<LogoProps> = ({ collapsed = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-8 h-8 rounded-lg bg-[#8E60FF] flex items-center justify-center shrink-0">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 8.5L12 4L20 8.5V15.5L12 20L4 15.5V8.5Z"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 12L20 8.5M12 12V20M12 12L4 8.5"
            stroke="#FFFFFF"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 6.2L16.5 10.6"
            stroke="#F1EBFF"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="font-display font-bold text-[15px] tracking-tight text-[#202020] whitespace-nowrap truncate">
            SpaciMore
          </div>
          <div className="text-[11px] font-medium text-[#777777] whitespace-nowrap truncate">
            Merchant Studio
          </div>
        </div>
      )}
    </div>
  );
};
