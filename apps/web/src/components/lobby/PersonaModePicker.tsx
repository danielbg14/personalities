'use client';

import type { PersonaSource } from '@personalities/shared';
import type { CategoryDto } from '@/lib/dto';
import { WORD_MODE_HINTS, WORD_MODE_LABELS } from '@/lib/format';

const MODES: PersonaSource[] = ['RANDOM', 'CATEGORY', 'CUSTOM'];

interface Props {
  mode: PersonaSource;
  onModeChange: (mode: PersonaSource) => void;
  categoryId: string | null;
  onCategoryChange: (id: string | null) => void;
  categories: CategoryDto[] | null;
  disabled?: boolean;
}

export function PersonaModePicker({ mode, onModeChange, categoryId, onCategoryChange, categories, disabled }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Режим на личностите" className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-bg-3/90 p-1">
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
              className={`rounded-lg px-1.5 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed sm:px-2 sm:text-sm ${
                active ? 'bg-teal text-[var(--on-accent)] shadow-md' : 'text-muted hover:text-ink disabled:hover:text-muted'
              }`}
            >
              {WORD_MODE_LABELS[m]}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted">{WORD_MODE_HINTS[mode]}</p>

      {mode === 'CATEGORY' && (
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-soft">
          Категория
          <select
            value={categoryId ?? ''}
            disabled={disabled || !categories}
            onChange={(e) => onCategoryChange(e.target.value || null)}
            className="h-12 w-full rounded-xl border border-line bg-bg-3 px-4 text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25 disabled:opacity-50"
          >
            <option value="">{categories ? 'Избери категория…' : 'Зареждане…'}</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.personaCount})
              </option>
            ))}
          </select>
          {categories && categories.length === 0 && (
            <span className="text-sm font-normal text-amber">Няма налични категории.</span>
          )}
        </label>
      )}
    </div>
  );
}
