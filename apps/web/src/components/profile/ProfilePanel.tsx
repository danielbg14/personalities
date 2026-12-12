'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiFetch, clearClientAuthState, errorMessage, fetchMe, postJson } from '@/lib/client-api';
import type { ProfileGameDto, PublicUserDto, StatisticsDto } from '@/lib/dto';
import { RESULT_LABELS, formatDate, initials, winRate } from '@/lib/format';

type Load =
  | { kind: 'loading' }
  | { kind: 'anonymous' }
  | { kind: 'ready'; user: PublicUserDto; stats: StatisticsDto | null; games: ProfileGameDto[] };

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 first:pl-0 sm:px-6">
      <span className={`font-display text-3xl font-extrabold tabular-nums sm:text-4xl ${tone ?? ''}`}>{value}</span>
      <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">{label}</span>
    </div>
  );
}

export function ProfilePanel() {
  const router = useRouter();
  const [state, setState] = useState<Load>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const user = await fetchMe();
        if (!user) {
          if (!cancelled) setState({ kind: 'anonymous' });
          return;
        }
        const [profile, gamesRes] = await Promise.all([
          apiFetch<{ statistics: StatisticsDto | null }>('/api/profile').catch(() => ({ statistics: null })),
          apiFetch<{ games: ProfileGameDto[] }>('/api/profile/games').catch(() => ({ games: [] })),
        ]);
        if (!cancelled) setState({ kind: 'ready', user, stats: profile.statistics, games: gamesRes.games });
      } catch {
        if (!cancelled) setState({ kind: 'anonymous' });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.kind === 'loading') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-muted" aria-live="polite">
        <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
        <p>Зареждане на профила…</p>
      </div>
    );
  }

  if (state.kind === 'anonymous') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Не си влязъл</h1>
        <p className="text-muted">Влез или започни като гост, за да виждаш профила и историята си.</p>
        <div className="mt-2 flex gap-3">
          <Link href="/login" className={buttonClasses('primary')}>
            Вход
          </Link>
          <Link href="/register" className={buttonClasses('secondary')}>
            Регистрация
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ProfileView
      user={state.user}
      stats={state.stats}
      games={state.games}
      onUserChange={(user) => setState({ ...state, user })}
      onLogout={async () => {
        try {
          await postJson('/api/auth/logout');
        } finally {
          clearClientAuthState();
          router.push('/');
          router.refresh();
        }
      }}
    />
  );
}

function ProfileView({
  user,
  stats,
  games,
  onUserChange,
  onLogout,
}: {
  user: PublicUserDto;
  stats: StatisticsDto | null;
  games: ProfileGameDto[];
  onUserChange: (u: PublicUserDto) => void;
  onLogout: () => Promise<void>;
}) {
  const [leaving, setLeaving] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-12">
      {/* identity */}
      <header className="flex flex-wrap items-center gap-5">
        <span
          className="grid size-20 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal to-teal-deep bg-cover bg-center font-display text-3xl font-extrabold text-[var(--on-accent)] shadow-[0_0_40px_-6px_var(--teal-glow)]"
          style={user.avatarUrl ? { backgroundImage: `url("${user.avatarUrl}")` } : undefined}
          aria-hidden
        >
          {!user.avatarUrl && initials(user.username)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-3xl font-extrabold sm:text-4xl">{user.username}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
            {user.isGuest ? <Badge tone="amber">Гост</Badge> : <Badge tone="teal">Профил</Badge>}
            {user.email && <span className="truncate">{user.email}</span>}
          </p>
        </div>
        <Button
          variant="ghost"
          loading={leaving}
          onClick={async () => {
            setLeaving(true);
            await onLogout();
          }}
        >
          Изход
        </Button>
      </header>

      {/* stats */}
      <section aria-label="Статистика" className="flex flex-wrap divide-x divide-line gap-y-4">
        <Stat label="Игри" value={stats?.gamesPlayed ?? 0} />
        <Stat label="Победи" value={stats?.wins ?? 0} tone="text-teal" />
        <Stat label="Загуби" value={stats?.losses ?? 0} />
        <Stat label="Равенства" value={stats?.draws ?? 0} tone="text-amber" />
        <Stat label="Успех" value={winRate(stats?.wins ?? 0, stats?.gamesPlayed ?? 0)} />
      </section>

      {user.isGuest && <ConvertGuestForm onConverted={onUserChange} />}

      <EditProfileForm key={`${user.username}|${user.avatarUrl ?? ''}`} user={user} onSaved={onUserChange} />

      {/* history */}
      <section className="flex flex-col gap-3" aria-label="Изиграни игри">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-soft">Изиграни игри</h2>
        {games.length === 0 ? (
          <p className="text-muted">Още няма приключили игри. Време е за първата!</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {games.map((g) => (
              <li key={g.gameId}>
                <Link
                  href={`/game/${g.gameId}/results`}
                  className="flex items-center gap-4 py-3.5 transition-colors hover:bg-surface sm:px-2"
                >
                  <Badge tone={g.result === 'WIN' ? 'teal' : g.result === 'DRAW' ? 'amber' : 'danger'} className="w-24 justify-center">
                    {RESULT_LABELS[g.result]}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate">
                    срещу <span className="font-semibold">{g.opponentNickname ?? 'опонент'}</span>
                  </span>
                  <span className="hidden text-sm text-muted sm:block">{g.turns} хода</span>
                  <span className="text-sm text-muted">{formatDate(g.endedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ConvertGuestForm({ onConverted }: { onConverted: (u: PublicUserDto) => void }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await postJson<{ user: PublicUserDto }>('/api/auth/convert-guest', { username, email, password });
      onConverted(user);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-amber/30 bg-amber/[0.05] p-5 sm:p-6" aria-label="Превърни в профил">
      <h2 className="font-display text-2xl font-bold text-amber">Запази прогреса си</h2>
      <p className="mt-1 text-muted">Превърни гост профила в истински – историята и статистиката остават.</p>
      <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input label="Потребителско име" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        <Input label="Имейл" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <div className="sm:col-span-2">
          <Input
            label="Парола"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            hint="Поне 8 символа"
            minLength={8}
            required
          />
        </div>
        {error && (
          <p className="text-sm text-danger sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" variant="amber" loading={loading}>
            Създай профил
          </Button>
        </div>
      </form>
    </section>
  );
}

function EditProfileForm({ user, onSaved }: { user: PublicUserDto; onSaved: (u: PublicUserDto) => void }) {
  const [username, setUsername] = useState(user.username);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const dirty = username.trim() !== user.username || avatarUrl.trim() !== (user.avatarUrl ?? '');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const { user: updated } = await apiFetch<{ user: PublicUserDto }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ username: username.trim(), avatarUrl: avatarUrl.trim() }),
      });
      onSaved(updated);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Редакция на профила">
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-soft">Профилни данни</h2>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Потребителско име"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setSaved(false);
          }}
          maxLength={20}
          required
        />
        <Input
          label="Аватар (линк към снимка)"
          type="url"
          value={avatarUrl}
          onChange={(e) => {
            setAvatarUrl(e.target.value);
            setSaved(false);
          }}
          placeholder="https://…"
        />
        {error && (
          <p className="text-sm text-danger sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="flex items-center gap-4 sm:col-span-2">
          <Button type="submit" variant="secondary" loading={loading} disabled={!dirty}>
            Запази
          </Button>
          {saved && <span className="msg-in text-sm text-teal">Запазено ✓</span>}
        </div>
      </form>
    </section>
  );
}
