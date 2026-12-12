'use client';

import type { PlayMode } from '@personalities/shared';
import { PLAY_MODE_HINTS, PLAY_MODE_LABELS } from '@/lib/format';

const MODES: PlayMode[] = ['ALTERNATING', 'FIXED_ASKER'];

interface Props {
  mode: PlayMode;
  onModeChange: (mode: PlayMode) => void;
  disabled?: boolean;
}

export function PlayModePicker({ mode, onModeChange, disabled }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-label="Режим на играта"
        className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-bg-3/90 p-1"
      >
        {MODES.map((m) => {
          const active = m === mode;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onModeChange(m)}
              className={`rounded-lg px-2 py-2.5 text-xs font-semibold transition-all disabled:cursor-not-allowed sm:text-sm ${
                active ? 'bg-teal text-[var(--on-accent)] shadow-md' : 'text-muted hover:text-ink disabled:hover:text-muted'
              }`}
            >
              {PLAY_MODE_LABELS[m]}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted">{PLAY_MODE_HINTS[mode]}</p>
    </div>
  );
}
