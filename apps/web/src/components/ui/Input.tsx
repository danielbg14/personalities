import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export const fieldBase =
  'w-full rounded-xl border bg-white/[0.04] px-4 text-ink placeholder:text-muted/70 transition-colors duration-200 focus:border-teal focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-teal/25 disabled:opacity-50';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hint?: ReactNode;
  error?: string | null;
  /** Content rendered inside the field on the right (e.g. a button). */
  trailing?: ReactNode;
}

export function Input({ label, hint, error, trailing, className = '', id, ...rest }: InputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${fieldBase} h-12 ${error ? 'border-danger/70' : 'border-line'} ${trailing ? 'pr-28' : ''} ${className}`}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {error ? (
        <p id={`${fieldId}-err`} className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
