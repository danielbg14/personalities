'use client';

import { GAME_CONFIG } from '@personalities/shared';
import { useNow } from '@/hooks/useNow';
import { formatTime } from '@/lib/format';

interface Props {
  /** ISO timestamp when the current turn ends. */
  endsAt: string | null;
  /** Highlight as the viewer's own countdown. */
  mine?: boolean;
  totalMs?: number;
  urgentAtMs?: number;
}

export function Timer({ endsAt, mine = false, totalMs = GAME_CONFIG.turnDurationMs, urgentAtMs = 10_000 }: Props) {
  const now = useNow(200, !!endsAt);
  const end = endsAt ? new Date(endsAt).getTime() : null;
  const known = end !== null && now > 0;
  const remaining = known ? Math.max(0, end - now) : null;
  const urgent = remaining !== null && remaining > 0 && remaining <= urgentAtMs;
  const fraction = remaining === null ? 0 : Math.min(1, remaining / totalMs);

  return (
    <div className="flex min-w-[5.5rem] flex-col items-end gap-1.5 sm:min-w-[8.5rem]" role="timer" aria-label="Оставащо време за хода">
      <span
        className={`font-mono text-3xl font-bold leading-none tabular-nums sm:text-5xl ${
          urgent ? 'timer-urgent' : remaining === 0 ? 'text-danger' : mine ? 'text-teal' : 'text-ink-soft'
        }`}
      >
        {remaining === null ? '--:--' : formatTime(remaining)}
      </span>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full origin-left rounded-full transition-[width] duration-200 ease-linear ${
            urgent ? 'bar-urgent bg-danger' : mine ? 'bg-teal' : 'bg-muted'
          }`}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
    </div>
  );
}
