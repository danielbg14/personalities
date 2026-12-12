'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { PlayMode, PersonaSource } from '@personalities/shared';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCategories } from '@/hooks/useCategories';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useGameSocket } from '@/hooks/useGameSocket';
import { ApiRequestError, apiFetch, ensureUser, errorMessage, postJson, tryResumeUser } from '@/lib/client-api';
import type { RoomDto, RoomPlayerDto } from '@/lib/dto';
import { clearActiveMatch, saveActiveMatch } from '@/lib/guest-resume';
import { PLAY_MODE_LABELS, WORD_MODE_LABELS, formatRoomCode, initials } from '@/lib/format';
import { PlayModePicker } from './PlayModePicker';
import { PersonaModePicker } from './PersonaModePicker';

const POLL_MS = 2000;

interface SettingsDraft {
  mode: PersonaSource;
  playMode: PlayMode;
  categoryId: string | null;
}

function Seat({ player, isMe }: { player: RoomPlayerDto | null; isMe: boolean }) {
  if (!player) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line px-4 py-4">
        <span className="grid size-12 place-items-center rounded-full border border-dashed border-line-strong">
          <span className="dot-breathe size-2.5 rounded-full bg-muted" />
        </span>
        <div>
          <p className="font-semibold text-ink-soft">Свободно място</p>
          <p className="text-sm text-muted">Чакаме опонент…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border px-4 py-4 transition-colors duration-300 ${
        player.isReady ? 'border-teal/40 bg-teal/[0.06]' : 'border-line bg-surface'
      }`}
    >
      <span
        className={`grid size-12 shrink-0 place-items-center rounded-full font-bold text-[var(--on-accent)] ${
          player.isReady ? 'turn-pulse bg-teal' : 'bg-gradient-to-br from-ink-soft to-muted'
        }`}
      >
        {initials(player.nickname)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate font-semibold">
          <span className="truncate">{player.nickname}</span>
          {isMe && <span className="text-sm font-normal text-muted">(ти)</span>}
        </p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {player.isHost && <Badge tone="amber">Домакин</Badge>}
        </div>
      </div>
      <Badge tone={player.isReady ? 'teal' : 'neutral'} dot pulse={!player.isReady}>
        {player.isReady ? 'Готов' : 'Не е готов'}
      </Badge>
    </div>
  );
}

export function LobbyPanel({ code }: { code: string }) {
  const router = useRouter();
  const { user, loading: userLoading, refresh: refreshUser } = useCurrentUser();

  const [room, setRoom] = useState<RoomDto | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<'ready' | 'join' | 'leave' | 'settings' | 'start' | 'rematch' | 'resume' | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const [nickname, setNickname] = useState('');
  const [wordDraft, setWordDraft] = useState<string | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<SettingsDraft | null>(null);

  /* ---- polling ---- */
  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ room: RoomDto }>(`/api/rooms/${code}`);
      setRoom(data.room);
      setNotFound(false);
      setLoadError(null);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 404) setNotFound(true);
      else setLoadError(errorMessage(e));
    }
  }, [code]);

  useEffect(() => {
    let stopped = false;
    const tick = () => {
      if (!stopped) void load();
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  /* ---- restore guest identity after accidental tab close ---- */
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const restored = await tryResumeUser();
      if (!cancelled && restored) await refreshUser();
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  /* ---- derived ---- */
  const game = room?.game ?? null;
  const players = room ? [...room.players].sort((a, b) => a.seat - b.seat) : [];
  const me = user ? players.find((p) => p.userId === user.id) ?? null : null;
  const isHost = !!me?.isHost;
  const isCustom = (settingsDraft?.mode ?? room?.personaMode) === 'CUSTOM';
  const gameStatus = game?.status;
  const canJoin =
    !!room && !me && room.status !== 'CLOSED' && (gameStatus === 'WAITING' || gameStatus === 'READY') && players.length < 2;
  const isFull = !!room && !me && players.length >= 2;
  const finished = gameStatus === 'FINISHED' || gameStatus === 'DRAW';
  const closed = (room?.status === 'CLOSED' && !finished) || gameStatus === 'CANCELLED';
  const locked = gameStatus === 'READY';
  const categories = useCategories(isHost && (settingsDraft?.mode ?? room?.personaMode) === 'CATEGORY');

  /* ---- navigate to the game once it starts ---- */
  const gameId = game?.id ?? '';
  const started = gameStatus === 'PLAYER_TURN' || gameStatus === 'IN_PROGRESS';
  const socket = useGameSocket({
    gameId,
    autoConnect: Boolean(gameId && (gameStatus === 'READY' || started)),
    handlers: {
      onState: () => void load(),
      onTurnStarted: () => {
        if (gameId) router.push(`/game/${gameId}`);
      },
    },
  });

  useEffect(() => {
    if (started && me && gameId) router.push(`/game/${gameId}`);
  }, [started, me, gameId, router]);

  useEffect(() => {
    if (me && gameId && code) saveActiveMatch({ roomCode: code, gameId });
  }, [me, gameId, code]);

  useEffect(() => {
    if (finished || closed) clearActiveMatch();
  }, [finished, closed]);

  /* ---- actions ---- */
  async function run<T>(kind: NonNullable<typeof busy>, fn: () => Promise<T>): Promise<T | undefined> {
    setBusy(kind);
    setActionError(null);
    setNotice(null);
    try {
      return await fn();
    } catch (e) {
      setActionError(errorMessage(e));
      return undefined;
    } finally {
      setBusy(null);
    }
  }

  async function startMatch() {
    await run('start', async () => {
      const result = await socket.startGame();
      if (!result.ok) throw new Error(result.error ?? 'Стартът се провали');
      if (gameId) router.push(`/game/${gameId}`);
    });
  }

  async function join() {
    await run('join', async () => {
      await ensureUser(nickname);
      const data = await postJson<{ room: RoomDto }>(`/api/rooms/${code}/join`);
      setRoom(data.room);
      await refreshUser();
    });
  }

  async function resumeSeat() {
    await run('resume', async () => {
      const restored = await tryResumeUser();
      if (!restored) throw new Error('Няма запазена гост-сесия в този браузър.');
      await refreshUser();
      const data = await apiFetch<{ room: RoomDto }>(`/api/rooms/${code}`);
      setRoom(data.room);
      const inRoom = data.room.players.some((p) => p.userId === restored.id);
      if (!inRoom) throw new Error('Тази гост-сесия не е играч в стаята.');
      const status = data.room.game?.status;
      const id = data.room.game?.id;
      if (id && (status === 'PLAYER_TURN' || status === 'IN_PROGRESS')) {
        router.push(`/game/${id}`);
      }
    });
  }

  async function toggleReady() {
    if (!me) return;
    const word = (wordDraft ?? me.customPersonaForOpponent ?? '').trim();
    await run('ready', async () => {
      const data = await postJson<{ room: RoomDto }>(`/api/rooms/${code}/ready`, {
        ready: !me.isReady,
        ...(isCustom && word ? { customPersonaForOpponent: word } : {}),
      });
      setRoom(data.room);
    });
  }

  async function applySettings(next: SettingsDraft) {
    if (next.mode === 'CATEGORY' && !next.categoryId) {
      setSettingsDraft(next); // wait for a category before calling the server
      return;
    }
    setSettingsDraft(next);
    const ok = await run('settings', async () => {
      const data = await postJson<{ room: RoomDto }>(`/api/rooms/${code}/settings`, {
        personaMode: next.mode,
        playMode: next.playMode,
        categoryId: next.mode === 'CATEGORY' ? next.categoryId : null,
      });
      setRoom(data.room);
      return true;
    });
    if (ok) setSettingsDraft(null);
  }

  async function leave() {
    const ok = await run('leave', async () => {
      await postJson(`/api/rooms/${code}/leave`);
      return true;
    });
    if (ok) router.push('/play');
  }

  async function rematch() {
    await run('rematch', async () => {
      const data = await postJson<{ room: RoomDto }>(`/api/rooms/${code}/rematch`);
      setRoom(data.room);
      setSettingsDraft(null);
      setWordDraft(null);
    });
  }

  async function copy(kind: 'code' | 'link') {
    const text = kind === 'code' ? code : `${window.location.origin}/room/${code}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setActionError('Копирането не е позволено от браузъра.');
    }
  }

  /* ---- states ---- */
  if (notFound) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <p className="font-display text-6xl font-extrabold text-amber">?</p>
        <h1 className="font-display text-3xl font-bold">Стаята не е намерена</h1>
        <p className="text-muted">
          Провери кода <span className="font-mono text-ink">{code}</span> и опитай отново.
        </p>
        <Link href="/play" className={buttonClasses('primary', 'md', 'mt-2')}>
          Към игрите
        </Link>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-muted" aria-live="polite">
        {loadError ? (
          <p className="text-danger">{loadError}</p>
        ) : (
          <>
            <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
            <p>Зареждане на стаята…</p>
          </>
        )}
      </div>
    );
  }

  const displayMode = settingsDraft?.mode ?? room.personaMode;
  const displayPlayMode = settingsDraft?.playMode ?? room.playMode;
  const displayCategory = settingsDraft ? settingsDraft.categoryId : room.categoryId;
  const wordValue = wordDraft ?? me?.customPersonaForOpponent ?? '';
  const bothPresent = players.length === 2;
  const readyBlocked = isCustom && !wordValue.trim();

  function draftBase(overrides: Partial<SettingsDraft> = {}): SettingsDraft {
    return {
      mode: displayMode,
      playMode: displayPlayMode,
      categoryId: displayCategory,
      ...overrides,
    };
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-9">
      {/* room code */}
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">Стая</p>
          <Badge tone={loadError ? 'danger' : 'teal'} dot pulse>
            {loadError ? 'Няма връзка' : 'На живо'}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <h1
            aria-label={`Код на стаята ${code}`}
            className="font-display text-[clamp(2.25rem,12vw,4.5rem)] font-extrabold tracking-[0.08em] text-teal sm:tracking-[0.12em]"
          >
            {formatRoomCode(code)}
          </h1>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => copy('code')}>
              {copied === 'code' ? 'Копирано ✓' : 'Копирай код'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => copy('link')}>
              {copied === 'link' ? 'Копирано ✓' : 'Копирай линк'}
            </Button>
          </div>
        </div>
      </header>

      {/* players */}
      <section aria-label="Играчи" className="flex flex-col gap-3">
        {[0, 1].map((seat) => {
          const p = players.find((x) => x.seat === seat) ?? null;
          return <Seat key={seat} player={p} isMe={!!p && p.userId === user?.id} />;
        })}
      </section>

      {closed && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-danger">Тази стая е затворена.</p>
      )}

      {finished && game && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-soft">Играта приключи. Можете да играете пак в същото лоби.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/game/${game.id}/results`} className={buttonClasses('secondary', 'sm')}>
              Резултати
            </Link>
            {me && (
              <Button variant="amber" size="sm" loading={busy === 'rematch'} onClick={rematch}>
                Играй пак
              </Button>
            )}
          </div>
        </div>
      )}

      {me && started && gameId && (
        <section className="flex flex-col gap-3 border-t border-line pt-7">
          <p className="text-ink-soft">Играта е в ход. Можеш да се върнеш към дъската.</p>
          <div>
            <Button size="lg" variant="primary" onClick={() => router.push(`/game/${gameId}`)}>
              Продължи играта
            </Button>
          </div>
        </section>
      )}

      {/* join */}
      {!me && !closed && !finished && (
        <section className="flex flex-col gap-4 border-t border-line pt-7">
          {isFull || started ? (
            <>
              <p className="text-amber">Стаята е пълна или играта вече е започнала.</p>
              <p className="text-sm text-muted">
                Ако преди малко си бил в тази стая и си затворил таба, опитай да продължиш със същия гост.
              </p>
              <div>
                <Button size="lg" variant="primary" onClick={resumeSeat} loading={busy === 'resume'} disabled={userLoading}>
                  Продължи като същия играч
                </Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-bold">Присъедини се към играта</h2>
              {!userLoading && !user && (
                <div className="max-w-sm">
                  <Input
                    label="Прякор (по избор)"
                    value={nickname}
                    maxLength={20}
                    placeholder="Гост"
                    onChange={(e) => setNickname(e.target.value)}
                    hint="Ще влезеш като гост – без регистрация."
                  />
                </div>
              )}
              <div>
                <Button size="lg" variant="amber" onClick={join} loading={busy === 'join'} disabled={!canJoin || userLoading}>
                  Влез в стаята
                </Button>
              </div>
            </>
          )}
        </section>
      )}

      {/* settings + ready */}
      {me && !closed && !finished && (
        <section className="flex flex-col gap-7 border-t border-line pt-7">
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-soft">Режим на думите</h2>
            {isHost ? (
              <PersonaModePicker
                mode={displayMode}
                onModeChange={(mode) => applySettings(draftBase({ mode }))}
                categoryId={displayCategory}
                onCategoryChange={(categoryId) => applySettings(draftBase({ categoryId }))}
                categories={categories}
                disabled={busy === 'settings' || locked}
              />
            ) : (
              <p className="flex items-center gap-3">
                <Badge tone="amber">{WORD_MODE_LABELS[displayMode]}</Badge>
                <span className="text-sm text-muted">Избира домакинът.</span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-soft">Режим на играта</h2>
            {isHost ? (
              <PlayModePicker
                mode={displayPlayMode}
                onModeChange={(playMode) => applySettings(draftBase({ playMode }))}
                disabled={busy === 'settings' || locked}
              />
            ) : (
              <p className="flex items-center gap-3">
                <Badge tone="teal">{PLAY_MODE_LABELS[displayPlayMode]}</Badge>
                <span className="text-sm text-muted">Избира домакинът.</span>
              </p>
            )}
            {isHost && locked && (
              <p className="text-sm text-muted">Махнете готовността, за да смените режима.</p>
            )}
          </div>

          {isCustom && (
            <Input
              label="Личност за опонента"
              placeholder="напр. Алберт Айнщайн"
              maxLength={40}
              value={wordValue}
              disabled={me.isReady}
              onChange={(e) => setWordDraft(e.target.value)}
              hint="Опонентът ще трябва да я отгатне. Не я споделяй!"
            />
          )}

          <div className="flex flex-col gap-4">
            {locked ? (
              <div
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal/40 bg-teal/[0.07] px-5 py-4"
                aria-live="polite"
              >
                <div className="flex items-center gap-3">
                  <span className="size-5 animate-spin rounded-full border-2 border-teal border-t-transparent" />
                  <p className="font-semibold text-teal">Изчакване на старт…</p>
                </div>
                {isHost && (
                  <Button
                    variant="primary"
                    onClick={startMatch}
                    loading={busy === 'start'}
                    disabled={!socket.connected}
                  >
                    Старт
                  </Button>
                )}
              </div>
            ) : (
              !bothPresent && <p className="text-sm text-muted">Играта започва, когато и двамата играчи са готови.</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                variant={me.isReady ? 'secondary' : 'primary'}
                onClick={toggleReady}
                loading={busy === 'ready'}
                disabled={!me.isReady && readyBlocked}
              >
                {me.isReady ? 'Не съм готов' : 'Готов съм'}
              </Button>
              <Button variant="ghost" onClick={leave} loading={busy === 'leave'}>
                Напусни стаята
              </Button>
            </div>
          </div>
        </section>
      )}

      {notice && <p className="text-sm text-amber">{notice}</p>}
      {actionError && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger" role="alert">
          {actionError}
        </p>
      )}
    </div>
  );
}
