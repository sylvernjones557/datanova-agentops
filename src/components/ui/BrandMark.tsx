import React from 'react';

interface BrandMarkProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ variant = 'light', size = 'md' }: BrandMarkProps) {
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  const textColor = variant === 'light' ? 'text-white' : 'text-[#301052]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`${iconBox} bg-[#E3EF70] flex items-center justify-center shrink-0 shadow-sm`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#301052]" fill="none">
          <path
            d="M4 17L10 6L14.5 13.5L20 5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="5" r="2" fill="currentColor" />
          <path
            d="M4 19.5H20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      </span>
      <span className={`${textSize} font-extrabold tracking-tight ${textColor}`}>
        DATA NOVA
      </span>
    </span>
  );
}
