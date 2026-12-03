import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...rest }: InputProps) {
  const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-semibold text-[#301052]">
        {label}
        {rest.required && <span className="text-red-600 ml-1" aria-hidden="true">*</span>}
      </label>
      <input
        id={inputId}
        className={`w-full min-h-[46px] rounded-2xl bg-white px-4 py-2.5 text-sm text-[#301052] placeholder:text-[#7134AC]/50 border transition-colors focus:outline-none focus:ring-2 focus:ring-[#58259A]/30 ${
          error
            ? 'border-red-500 focus:border-red-600'
            : 'border-[#BDA9D4]/70 focus:border-[#58259A]'
        } disabled:bg-[#F0E8FA]/60 disabled:text-[#421C70]/60 ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#421C70]/70">{hint}</p>
      ) : null}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, id, className = '', ...rest }: TextareaProps) {
  const inputId = id || `textarea-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-semibold text-[#301052]">
        {label}
        {rest.required && <span className="text-red-600 ml-1" aria-hidden="true">*</span>}
      </label>
      <textarea
        id={inputId}
        className={`w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#301052] placeholder:text-[#7134AC]/50 border transition-colors focus:outline-none focus:ring-2 focus:ring-[#58259A]/30 ${
          error
            ? 'border-red-500 focus:border-red-600'
            : 'border-[#BDA9D4]/70 focus:border-[#58259A]'
        } disabled:bg-[#F0E8FA]/60 disabled:text-[#421C70]/60 ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#421C70]/70">{hint}</p>
      ) : null}
    </div>
  );
}
