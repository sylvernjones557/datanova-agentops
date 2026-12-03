import { Loader2 } from 'lucide-react';
import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-[#E3EF70] text-[#301052] hover:bg-[#d7e556] active:scale-[0.98] rounded-full font-bold shadow-sm border border-[#d1df4c]',
    secondary:
      'bg-[#58259A] text-white hover:bg-[#7134AC] active:scale-[0.98] rounded-2xl font-semibold shadow-sm',
    outline:
      'bg-[#F0E8FA] text-[#421C70] hover:bg-[#e5d8f6] border border-[#BDA9D4]/60 rounded-2xl font-semibold',
    destructive:
      'bg-red-600 text-white hover:bg-red-700 active:scale-[0.98] rounded-2xl font-semibold shadow-sm',
    ghost:
      'bg-transparent text-[#421C70] hover:bg-[#F0E8FA] rounded-xl font-medium',
  };

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-[38px] px-4 py-1.5 text-xs gap-1.5',
    md: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
    lg: 'min-h-[48px] px-7 py-3 text-base gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58259A] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon ? <span className="shrink-0">{icon}</span> : null}
      <span>{children}</span>
    </button>
  );
}
