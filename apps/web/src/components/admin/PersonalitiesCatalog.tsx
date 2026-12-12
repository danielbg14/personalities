'use client';

import { useMemo, useState } from 'react';
import { PortraitImage } from '@/components/game/PortraitImage';

export interface CatalogPersona {
  id: string;
  name: string;
  imageUrl: string | null;
  locale: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
}

export function PersonalitiesCatalog({ people }: { people: CatalogPersona[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [brokenOnly, setBrokenOnly] = useState(false);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of people) {
      if (p.categorySlug && p.categoryName) map.set(p.categorySlug, p.categoryName);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], 'bg'));
  }, [people]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('bg');
    return people.filter((p) => {
      if (category !== 'all' && p.categorySlug !== category) return false;
      if (brokenOnly && !broken[p.id]) return false;
      if (!q) return true;
      return p.name.toLocaleLowerCase('bg').includes(q) || (p.categoryName ?? '').toLocaleLowerCase('bg').includes(q);
    });
  }, [people, query, category, brokenOnly, broken]);

  const brokenCount = Object.values(broken).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Търсене</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Име или категория…"
            className="h-11 rounded-xl border border-line bg-white/[0.04] px-4 text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
          />
        </label>

        <label className="flex min-w-[12rem] flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Категория</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 rounded-xl border border-line bg-bg-2 px-3 text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
          >
            <option value="all">Всички ({people.length})</option>
            {categories.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm text-ink-soft">
          <input
            type="checkbox"
            checked={brokenOnly}
            onChange={(e) => setBrokenOnly(e.target.checked)}
            className="size-4 accent-[var(--amber)]"
          />
          Само счупени снимки ({brokenCount})
        </label>
      </div>

      <p className="text-sm text-muted">
        Показваш {filtered.length} от {people.length}
      </p>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {filtered.map((p) => {
          const isBroken = broken[p.id];
          return (
            <article
              key={p.id}
              className={`overflow-hidden rounded-2xl border bg-bg-3 ${
                isBroken ? 'border-danger/50' : 'border-line'
              }`}
            >
              <div className="relative aspect-[3/4] bg-bg-2">
                {p.imageUrl ? (
                  <PortraitImage
                    src={p.imageUrl}
                    alt={p.name}
                    className="portrait-face--square"
                    onLoadError={() => setBroken((prev) => ({ ...prev, [p.id]: true }))}
                  />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-danger">Няма URL</div>
                )}
                {isBroken && (
                  <span className="absolute left-2 top-2 rounded-md bg-danger px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-white">
                    404
                  </span>
                )}
              </div>
              <div className="space-y-1 border-t border-line px-3 py-2.5">
                <h2 className="font-display text-lg font-semibold leading-tight text-ink">{p.name}</h2>
                <p className="text-xs uppercase tracking-[0.18em] text-muted">{p.categoryName ?? '—'}</p>
                {p.imageUrl && (
                  <a
                    href={p.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-[0.7rem] text-teal hover:underline"
                    title={p.imageUrl}
                  >
                    {p.imageUrl.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="rounded-xl border border-line bg-surface px-4 py-8 text-center text-muted">Няма резултати.</p>
      )}
    </div>
  );
}
