import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'amber' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold select-none whitespace-nowrap transition-all duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-45';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-teal text-[#04201c] shadow-[0_8px_30px_-8px_var(--teal-glow)] hover:bg-[#5eead4] hover:shadow-[0_10px_36px_-6px_var(--teal-glow)]',
  amber:
    'bg-amber text-[#2a1800] shadow-[0_8px_30px_-8px_var(--amber-glow)] hover:bg-[#fbbf24] hover:shadow-[0_10px_36px_-6px_var(--amber-glow)]',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-teal/60 hover:bg-surface-2',
  ghost: 'text-muted hover:bg-surface hover:text-ink',
  danger: 'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-[0.95rem]',
  lg: 'h-14 px-8 text-lg',
};

/** Class string so `<Link>` can look exactly like a button. */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
