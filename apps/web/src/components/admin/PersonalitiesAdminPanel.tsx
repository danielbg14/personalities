'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortraitImage } from '@/components/game/PortraitImage';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiFetch, errorMessage, postJson } from '@/lib/client-api';

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminPersonality {
  id: string;
  name: string;
  imageUrl: string | null;
  imageFocusX: number;
  imageFocusY: number;
  imageZoom: number;
  locale: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
}

type Draft = {
  id?: string;
  name: string;
  imageUrl: string;
  categoryId: string;
  imageFocusX: number;
  imageFocusY: number;
  imageZoom: number;
};

const emptyDraft = (): Draft => ({
  name: '',
  imageUrl: '',
  categoryId: '',
  imageFocusX: 50,
  imageFocusY: 18,
  imageZoom: 1,
});

export function PersonalitiesAdminPanel() {
  const router = useRouter();
  const [people, setPeople] = useState<AdminPersonality[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ personalities: AdminPersonality[]; categories: AdminCategory[] }>(
        '/api/admin/personalities',
      );
      setPeople(data.personalities);
      setCategories(data.categories);
      setError(null);
    } catch (e) {
      const status = e && typeof e === 'object' && 'status' in e ? Number(e.status) : 0;
      if (status === 401) {
        router.replace('/admin/login');
        return;
      }
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-time catalog fetch
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('bg');
    return people.filter((p) => {
      if (categoryFilter !== 'all' && p.categorySlug !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLocaleLowerCase('bg').includes(q) ||
        (p.categoryName ?? '').toLocaleLowerCase('bg').includes(q)
      );
    });
  }, [people, query, categoryFilter]);

  function openCreate() {
    setDraft(emptyDraft());
    setNotice(null);
    setError(null);
  }

  function openEdit(p: AdminPersonality) {
    setDraft({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl ?? '',
      categoryId: p.categoryId ?? '',
      imageFocusX: p.imageFocusX,
      imageFocusY: p.imageFocusY,
      imageZoom: p.imageZoom ?? 1,
    });
    setNotice(null);
    setError(null);
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        name: draft.name.trim(),
        imageUrl: draft.imageUrl.trim() || null,
        categoryId: draft.categoryId || null,
        imageFocusX: draft.imageFocusX,
        imageFocusY: draft.imageFocusY,
        imageZoom: draft.imageZoom,
      };
      if (draft.id) {
        const data = await apiFetch<{ personality: AdminPersonality }>(`/api/admin/personalities/${draft.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setPeople((prev) => prev.map((p) => (p.id === data.personality.id ? data.personality : p)));
        setDraft({
          id: data.personality.id,
          name: data.personality.name,
          imageUrl: data.personality.imageUrl ?? '',
          categoryId: data.personality.categoryId ?? '',
          imageFocusX: data.personality.imageFocusX,
          imageFocusY: data.personality.imageFocusY,
          imageZoom: data.personality.imageZoom ?? 1,
        });
        setNotice('Запазено.');
      } else {
        const data = await postJson<{ personality: AdminPersonality }>('/api/admin/personalities', payload);
        setPeople((prev) => [...prev, data.personality].sort((a, b) => a.name.localeCompare(b.name, 'bg')));
        setDraft({
          id: data.personality.id,
          name: data.personality.name,
          imageUrl: data.personality.imageUrl ?? '',
          categoryId: data.personality.categoryId ?? '',
          imageFocusX: data.personality.imageFocusX,
          imageFocusY: data.personality.imageFocusY,
          imageZoom: data.personality.imageZoom ?? 1,
        });
        setNotice('Създадено.');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!draft?.id) return;
    if (!window.confirm(`Изтриване на „${draft.name}“?`)) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/personalities/${draft.id}`, { method: 'DELETE' });
      setPeople((prev) => prev.filter((p) => p.id !== draft.id));
      setDraft(null);
      setNotice('Изтрито.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await postJson('/api/admin/auth/logout');
    router.replace('/admin/login');
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-muted">
        <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
        <p>Зареждане…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber">Админ</p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">Личности</h1>
          <p className="mt-1 text-ink-soft">Редакция на каталога, снимки и позиция в рамката.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={openCreate}>
            Нова личност
          </Button>
          <Button variant="ghost" onClick={logout}>
            Изход
          </Button>
        </div>
      </header>

      {(error || notice) && (
        <p
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            error ? 'border-danger/30 bg-danger/10 text-danger' : 'border-teal/30 bg-teal/10 text-teal'
          }`}
          role="status"
        >
          {error ?? notice}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Търсене…"
              className="h-11 min-w-[12rem] flex-1 rounded-xl border border-line bg-white/[0.04] px-4 text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-11 rounded-xl border border-line bg-bg-2 px-3 text-ink focus:border-teal focus:outline-none"
            >
              <option value="all">Всички ({people.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openEdit(p)}
                className={`overflow-hidden rounded-2xl border text-left transition ${
                  draft?.id === p.id ? 'border-teal ring-2 ring-teal/30' : 'border-line hover:border-line-strong'
                }`}
              >
                <div className="aspect-[3/4] bg-bg-2">
                  {p.imageUrl ? (
                    <PortraitImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="portrait-face--square"
                      focusX={p.imageFocusX}
                      focusY={p.imageFocusY}
                      zoom={p.imageZoom}
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-xs text-muted">Няма снимка</div>
                  )}
                </div>
                <div className="border-t border-line px-2.5 py-2">
                  <p className="truncate font-display text-base font-semibold text-ink">{p.name}</p>
                  <p className="truncate text-[0.65rem] uppercase tracking-[0.16em] text-muted">
                    {p.categoryName ?? '—'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          {draft ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-line bg-bg-3 p-4">
              <h2 className="font-display text-2xl font-semibold">{draft.id ? 'Редакция' : 'Нова личност'}</h2>

              <div className="mx-auto aspect-[3/4] w-full max-w-[14rem] overflow-hidden rounded-xl border border-line bg-bg-2">
                {draft.imageUrl ? (
                  <PortraitImage
                    key={draft.imageUrl}
                    src={draft.imageUrl}
                    alt={draft.name || 'preview'}
                    className="portrait-face--square"
                    focusX={draft.imageFocusX}
                    focusY={draft.imageFocusY}
                    zoom={draft.imageZoom}
                  />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted">Преглед</div>
                )}
              </div>

              <Input label="Име" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <Input
                label="URL на снимка"
                value={draft.imageUrl}
                onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                placeholder="/portraits/… или https://…"
              />

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink-soft">Категория</span>
                <select
                  value={draft.categoryId}
                  onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                  className="h-11 rounded-xl border border-line bg-bg-2 px-3 text-ink"
                >
                  <option value="">— без —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink-soft">Фокус X ({Math.round(draft.imageFocusX)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.imageFocusX}
                  onChange={(e) => setDraft((d) => (d ? { ...d, imageFocusX: Number(e.target.value) } : d))}
                  className="w-full accent-[var(--teal)]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink-soft">Фокус Y ({Math.round(draft.imageFocusY)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.imageFocusY}
                  onChange={(e) => setDraft((d) => (d ? { ...d, imageFocusY: Number(e.target.value) } : d))}
                  className="w-full accent-[var(--teal)]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink-soft">
                  Зуум ({draft.imageZoom.toFixed(2)}×)
                </span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={draft.imageZoom}
                  onChange={(e) => setDraft((d) => (d ? { ...d, imageZoom: Number(e.target.value) } : d))}
                  className="w-full accent-[var(--amber)]"
                />
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="primary" loading={busy} onClick={save} disabled={!draft.name.trim()}>
                  Запази
                </Button>
                {draft.id && (
                  <Button variant="danger" loading={busy} onClick={remove}>
                    Изтрий
                  </Button>
                )}
                <Button variant="ghost" onClick={() => setDraft(null)} disabled={busy}>
                  Затвори
                </Button>
              </div>
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
              Избери личност или създай нова.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
