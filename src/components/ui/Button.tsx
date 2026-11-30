import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'whatsapp';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-studio-primary text-white hover:bg-studio-primary-hover active:scale-[0.985]',
  secondary:
    'border border-studio-rose/45 bg-studio-card text-studio-primary hover:bg-studio-rose/15 active:scale-[0.985]',
  outline:
    'border border-studio-border bg-white text-studio-ink hover:border-studio-rose/60 hover:bg-studio-card active:scale-[0.985]',
  ghost:
    'bg-transparent text-studio-muted hover:bg-studio-card hover:text-studio-ink',
  danger:
    'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 active:scale-[0.985]',
  whatsapp:
    'bg-[#1F7A4C] text-white hover:bg-[#19643E] active:scale-[0.985]',
};

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 focus-visible:ring-offset-2 focus-visible:ring-offset-studio-bg disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
