import type { HTMLAttributes } from 'react';

export type BadgeTone = 'neutral' | 'teal' | 'amber' | 'danger';

const tones: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: 'border-line bg-surface text-ink-soft', dot: 'bg-muted' },
  teal: { box: 'border-teal/30 bg-teal/10 text-teal', dot: 'bg-teal' },
  amber: { box: 'border-amber/30 bg-amber/10 text-amber', dot: 'bg-amber' },
  danger: { box: 'border-danger/30 bg-danger/10 text-danger', dot: 'bg-danger' },
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
}

export function Badge({ tone = 'neutral', dot = false, pulse = false, className = '', children, ...rest }: BadgeProps) {
  const t = tones[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${t.box} ${className}`}
      {...rest}
    >
      {dot && <span aria-hidden className={`size-1.5 rounded-full ${t.dot} ${pulse ? 'dot-breathe' : ''}`} />}
      {children}
    </span>
  );
}
