import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'default' | 'purple' | 'lime';
  icon?: React.ReactNode;
}

export function StatCard({ label, value, helper, tone = 'default', icon }: StatCardProps) {
  const containerClass =
    tone === 'purple'
      ? 'bg-[#421C70] text-white border-[#58259A]'
      : tone === 'lime'
      ? 'bg-[#E3EF70] text-[#301052] border-[#d3e24e]'
      : 'bg-white text-[#301052] border-[#BDA9D4]/40';

  const labelClass =
    tone === 'purple'
      ? 'text-[#BDA9D4]'
      : tone === 'lime'
      ? 'text-[#421C70]'
      : 'text-[#421C70]/75';

  const helperClass =
    tone === 'purple'
      ? 'text-white/75'
      : tone === 'lime'
      ? 'text-[#301052]/80'
      : 'text-[#421C70]/65';

  return (
    <div className={`rounded-3xl border p-5 shadow-xs flex flex-col justify-between gap-3 ${containerClass}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`text-xs font-semibold tracking-wide ${labelClass}`}>{label}</span>
        {icon && <span className="shrink-0 opacity-85">{icon}</span>}
      </div>
      <div>
        <div className="text-3xl font-extrabold tracking-tight tabular-nums leading-none">{value}</div>
        {helper && <p className={`text-xs mt-2 leading-snug ${helperClass}`}>{helper}</p>}
      </div>
    </div>
  );
}
