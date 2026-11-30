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
    'bg-studio-primary text-white hover:bg-studio-primary-hover active:scale-[0.99] shadow-sm',
  secondary:
    'bg-studio-rose/20 text-studio-primary hover:bg-studio-rose/30 active:scale-[0.99]',
  outline:
    'border border-studio-border bg-white text-studio-ink hover:bg-studio-card active:scale-[0.99]',
  ghost:
    'bg-transparent text-studio-muted hover:bg-studio-card hover:text-studio-ink',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.99]',
  whatsapp:
    'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.99] shadow-sm',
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
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
