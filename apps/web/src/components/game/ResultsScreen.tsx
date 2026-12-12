'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/nav/AppHeader';
import { Button, buttonClasses } from '@/components/ui/Button';
import { ApiRequestError, apiFetch, errorMessage, postJson, tryResumeUser } from '@/lib/client-api';
import type { GameHistoryDto, GameViewDto, RoomDto } from '@/lib/dto';
import { Conversation } from './Conversation';
import { PortraitImage } from './PortraitImage';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; status: number }
  | { kind: 'locked'; view: GameViewDto }
  | { kind: 'ready'; view: GameViewDto; history: GameHistoryDto };

function matches(ref: string | null, p: { playerId: string; userId: string | null }): boolean {
  return !!ref && (ref === p.playerId || ref === p.userId);
}

export function ResultsScreen({ gameId }: { gameId: string }) {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await tryResumeUser();
        const view = await apiFetch<GameViewDto>(`/api/games/${gameId}`);
        let next: State;
        try {
          const history = await apiFetch<GameHistoryDto>(`/api/games/${gameId}/history`);
          next = { kind: 'ready', view, history };
        } catch (e) {
          if (e instanceof ApiRequestError && e.status === 403) next = { kind: 'locked', view };
          else throw e;
        }
        if (!cancelled) setState(next);
      } catch (firstErr) {
        let err: unknown = firstErr;
        if (
          err instanceof ApiRequestError &&
          (err.status === 401 || err.status === 403) &&
          (await tryResumeUser())
        ) {
          try {
            const view = await apiFetch<GameViewDto>(`/api/games/${gameId}`);
            const history = await apiFetch<GameHistoryDto>(`/api/games/${gameId}/history`);
            if (!cancelled) setState({ kind: 'ready', view, history });
            return;
          } catch (retryErr) {
            err = retryErr;
          }
        }
        if (!cancelled) {
          setState({
            kind: 'error',
            message: errorMessage(err),
            status: err instanceof ApiRequestError ? err.status : 0,
          });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        {state.kind === 'loading' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-muted" aria-live="polite">
            <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
            <p>Зареждане на резултата…</p>
          </div>
        )}

        {state.kind === 'error' && (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <h1 className="font-display text-3xl font-bold">Резултатът не е достъпен</h1>
            <p className="text-muted">{state.message}</p>
            <Link href={state.status === 401 ? '/login' : '/play'} className={buttonClasses('primary')}>
              {state.status === 401 ? 'Вход' : 'Към игрите'}
            </Link>
          </div>
        )}

        {state.kind === 'locked' && (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <p className="font-display text-6xl font-extrabold text-amber">…</p>
            <h1 className="font-display text-3xl font-bold">Играта още не е приключила</h1>
            <p className="max-w-sm text-muted">Историята на разговора се отключва след края на играта.</p>
            <Link href={`/game/${gameId}`} className={buttonClasses('primary')}>
              Обратно към играта
            </Link>
          </div>
        )}

        {state.kind === 'ready' && <Outcome view={state.view} history={state.history} />}
      </main>
    </>
  );
}

function Outcome({ view, history }: { view: GameViewDto; history: GameHistoryDto }) {
  const router = useRouter();
  const me = view.me;
  const roomCode = view.game.roomCode;
  const [lobbyBusy, setLobbyBusy] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  const draw = history.status === 'DRAW';
  const won = !draw && matches(history.winnerId, me);
  const winner = history.players.find((p) => matches(history.winnerId, p));
  const fixedAsker = history.playMode === 'FIXED_ASKER';
  const solvedCount = history.personas.filter((w) => w.solvedAtTurn != null).length;

  const headline = draw ? 'Равенство' : won ? 'Победа!' : 'Загуба';
  const tone = draw ? 'text-amber' : won ? 'text-teal' : 'text-danger';
  const sub = draw
    ? fixedAsker && solvedCount >= 2
      ? 'И двамата познаха с еднакъв брой ходове.'
      : 'Ходовете свършиха, а никой не позна личността.'
    : fixedAsker
      ? won
        ? solvedCount >= 2
          ? 'Позна с по-малко ходове. Браво!'
          : 'Позна личността — опонентът не успя навреме.'
        : solvedCount >= 2
          ? `${winner?.nickname ?? 'Опонентът'} позна с по-малко ходове.`
          : `${winner?.nickname ?? 'Опонентът'} позна личността.`
      : won
        ? 'Позна личността първи. Браво!'
        : `${winner?.nickname ?? 'Опонентът'} позна личността първи.`;

  const isMine = (id: string) => id === me.playerId || (me.userId !== null && id === me.userId);
  const nameFor = (id: string) => history.players.find((p) => p.playerId === id || p.userId === id)?.nickname ?? 'Система';

  async function backToLobby() {
    setLobbyBusy(true);
    setLobbyError(null);
    try {
      await tryResumeUser();
      await postJson<{ room: RoomDto }>(`/api/rooms/${roomCode}/rematch`);
      router.push(`/room/${roomCode}`);
    } catch (firstErr) {
      let err: unknown = firstErr;
      if (
        err instanceof ApiRequestError &&
        (err.status === 401 || err.status === 403) &&
        (await tryResumeUser())
      ) {
        try {
          await postJson<{ room: RoomDto }>(`/api/rooms/${roomCode}/rematch`);
          router.push(`/room/${roomCode}`);
          return;
        } catch (retryErr) {
          err = retryErr;
        }
      }
      setLobbyError(errorMessage(err));
      setLobbyBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-muted">Край на играта</p>
        <h1 className={`rise-in font-display font-extrabold leading-[0.95] text-[clamp(3.5rem,13vw,7rem)] ${tone}`}>
          {headline}
        </h1>
        <p className="text-xl text-ink-soft">{sub}</p>
      </header>

      <section aria-label="Личностите" className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
        {history.personas.map((w) => (
          <div key={w.playerId} className="bg-bg-2/90 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              {isMine(w.playerId) ? 'Твоята личност беше' : `Личността на ${w.nickname} беше`}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-xl border border-line bg-bg-3">
                {w.imageUrl ? (
                  <PortraitImage
                    src={w.imageUrl}
                    alt={w.name ?? ''}
                    className="portrait-face--square"
                    focusX={w.imageFocusX}
                    focusY={w.imageFocusY}
                    zoom={w.imageZoom}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted">·</div>
                )}
              </div>
              <p className="font-display text-3xl font-extrabold text-copper">{w.name ?? '—'}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3" aria-label="История на разговора">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-soft">Отключена история</h2>
        <div className="scrollbar-slim max-h-[28rem] overflow-y-auto rounded-2xl border border-line bg-bg-3/90 p-3">
          <Conversation
            messages={history.messages}
            isMine={isMine}
            nameFor={nameFor}
            follow={false}
            showTurns
            emptyHint="В тази игра няма съобщения."
          />
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <Link href="/play" className={buttonClasses('primary', 'lg')}>
            Нова игра
          </Link>
          <Button variant="amber" size="lg" loading={lobbyBusy} onClick={backToLobby}>
            В същото лоби
          </Button>
          <Link href="/profile" className={buttonClasses('secondary', 'lg')}>
            Профил
          </Link>
        </div>
        {lobbyError && (
          <p className="text-sm text-danger" role="alert">
            {lobbyError}
          </p>
        )}
      </div>
    </div>
  );
}
