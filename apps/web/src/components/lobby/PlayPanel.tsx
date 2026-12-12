'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { PlayMode, PersonaSource } from '@personalities/shared';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCategories } from '@/hooks/useCategories';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ensureUser, errorMessage, postJson } from '@/lib/client-api';
import type { RoomDto } from '@/lib/dto';
import { loadActiveMatch, type ActiveMatch } from '@/lib/guest-resume';
import { normalizeRoomCode } from '@/lib/format';
import { PlayModePicker } from './PlayModePicker';
import { PersonaModePicker } from './PersonaModePicker';

export function PlayPanel() {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();

  const [nickname, setNickname] = useState('');
  const [mode, setMode] = useState<PersonaSource>('RANDOM');
  const [playMode, setPlayMode] = useState<PlayMode>('ALTERNATING');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const categories = useCategories(mode === 'CATEGORY');

  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeMatch] = useState<ActiveMatch | null>(() => loadActiveMatch());

  const needsNickname = !userLoading && !user;

  async function create() {
    if (mode === 'CATEGORY' && !categoryId) {
      setError('Изберете категория.');
      return;
    }
    setBusy('create');
    setError(null);
    try {
      await ensureUser(nickname);
      const { room } = await postJson<{ room: RoomDto }>('/api/rooms', {
        personaMode: mode,
        playMode,
        categoryId: mode === 'CATEGORY' ? categoryId : null,
      });
      router.push(`/room/${room.code}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(null);
    }
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) {
      setError('Кодът на стаята е 6 символа.');
      return;
    }
    setBusy('join');
    setError(null);
    try {
      await ensureUser(nickname);
      await postJson(`/api/rooms/${code}/join`);
      router.push(`/room/${code}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Готов ли си за игра?</h1>
        <p className="mt-2 max-w-xl text-muted">
          Създай стая и изпрати кода на приятел или влез в чужда стая с код.
          {needsNickname && ' Ще те запишем като гост – без регистрация.'}
        </p>
      </div>

      {needsNickname && (
        <div className="max-w-sm">
          <Input
            label="Прякор (по избор)"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            placeholder="Гост"
          />
        </div>
      )}

      {activeMatch && (
        <div className="flex flex-col gap-3 rounded-2xl border border-teal/30 bg-teal/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-soft">Имаш незавършена игра. Можеш да се върнеш към нея.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/game/${activeMatch.gameId}`} className={buttonClasses('primary', 'sm')}>
              Продължи играта
            </Link>
            <Link href={`/room/${activeMatch.roomCode}`} className={buttonClasses('secondary', 'sm')}>
              Към лобито
            </Link>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="grid gap-10 md:grid-cols-2 md:gap-0">
        {/* create */}
        <section className="flex flex-col gap-5 md:pr-10">
          <h2 className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-teal">
            <span className="grid size-6 place-items-center rounded-full border border-teal/40 text-xs">1</span>
            Нова стая
          </h2>
          <PersonaModePicker
            mode={mode}
            onModeChange={setMode}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            categories={categories}
          />
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink-soft">Режим на играта</p>
            <PlayModePicker mode={playMode} onModeChange={setPlayMode} />
          </div>
          <Button size="lg" onClick={create} loading={busy === 'create'} disabled={busy === 'join'}>
            Създай стая
          </Button>
        </section>

        {/* join */}
        <section className="flex flex-col gap-5 border-line md:border-l md:pl-10">
          <h2 className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-amber">
            <span className="grid size-6 place-items-center rounded-full border border-amber/40 text-xs">2</span>
            Влез с код
          </h2>
          <form onSubmit={join} className="flex flex-col gap-5">
            <Input
              label="Код на стаята"
              value={code}
              onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
              placeholder="ABC123"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="text-center font-mono text-2xl font-bold uppercase tracking-[0.35em]"
            />
            <Button
              type="submit"
              size="lg"
              variant="amber"
              loading={busy === 'join'}
              disabled={busy === 'create' || code.length !== 6}
            >
              Влез в стаята
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
