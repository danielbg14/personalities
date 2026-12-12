'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameMessagePayload, GuessResultPayload, TurnPhase, TurnStartedPayload } from '@personalities/shared';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useGameSocket, type SocketStatus } from '@/hooks/useGameSocket';
import { ApiRequestError, apiFetch, tryResumeUser } from '@/lib/client-api';
import type { GameMessageDto, GameViewDto } from '@/lib/dto';
import { clearActiveMatch, saveActiveMatch } from '@/lib/guest-resume';
import { formatRoomCode } from '@/lib/format';
import { resolveTurnPhase } from '@/lib/turn-phase';
import { GameBoard, type GuessFeedback } from './GameBoard';


const POLL_OFFLINE_MS = 3000;
const POLL_ONLINE_MS = 15000;
const NO_SERVER = 'Няма връзка с игровия сървър. Опитай отново след малко.';

function mergeMessages(prev: GameMessageDto[], incoming: GameMessageDto[]): GameMessageDto[] {
  const byId = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function isCurrent(view: GameViewDto, playerId: string | null): boolean {
  if (!playerId) return false;
  return playerId === view.me.playerId || (view.me.userId !== null && playerId === view.me.userId);
}

export function GameScreen({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [view, setView] = useState<GameViewDto | null>(null);
  const [messages, setMessages] = useState<GameMessageDto[]>([]);
  const [fatal, setFatal] = useState<{ message: string; status: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [guessFeedback, setGuessFeedback] = useState<GuessFeedback | null>(null);
  const [connection, setConnection] = useState<SocketStatus>('idle');
  const [opponentTyping, setOpponentTyping] = useState(false);
  const feedbackId = useRef(0);
  const typingClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const meRef = useRef<GameViewDto['me'] | null>(null);

  /* ---- REST snapshot ---- */
  const refresh = useCallback(async () => {
    const load = async () => {
      const data = await apiFetch<GameViewDto>(`/api/games/${gameId}`);
      meRef.current = data.me;
      setView(data);
      setMessages((prev) => mergeMessages(prev, data.messages));
      setFatal(null);
      if (data.game.roomCode) saveActiveMatch({ roomCode: data.game.roomCode, gameId });
    };

    try {
      await tryResumeUser();
      await load();
    } catch (e) {
      if (e instanceof ApiRequestError && [401, 403].includes(e.status)) {
        const restored = await tryResumeUser();
        if (restored) {
          try {
            await load();
            return;
          } catch (retryErr) {
            if (retryErr instanceof ApiRequestError && [401, 403, 404].includes(retryErr.status)) {
              setFatal({ message: retryErr.message, status: retryErr.status });
            }
            return;
          }
        }
        setFatal({ message: e.message, status: e.status });
        return;
      }
      if (e instanceof ApiRequestError && e.status === 404) {
        setFatal({ message: e.message, status: e.status });
      }
      // transient network errors: keep the last known state
    }
  }, [gameId]);

  /* ---- realtime (stub: degrades gracefully when the server is down) ---- */
  const socket = useGameSocket({
    gameId,
    handlers: {
      onStatusChange: setConnection,
      onMessage: (p: GameMessagePayload) => {
        // Ignore non-message payloads (e.g. accidental full state objects)
        const validTypes = new Set(['QUESTION', 'ANSWER', 'GUESS', 'SYSTEM']);
        if (!p || typeof p.content !== 'string' || !p.playerId || !validTypes.has(p.type)) {
          void refresh();
          return;
        }
        const msg: GameMessageDto = {
          id: p.id ?? `${p.type}-${p.createdAt ?? Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: p.type,
          content: p.content,
          playerId: p.playerId,
          turnId: p.turnId,
          createdAt: p.createdAt ?? new Date().toISOString(),
        };
        setMessages((prev) => mergeMessages(prev, [msg]));
      },

      onTurnStarted: (payload) => {
        setNotice(null);
        setOpponentTyping(false);
        // Server often emits a full PlayerView on TURN_STARTED (via emitViews).
        const viewLike = payload as Partial<{
          currentPlayerId: string;
          currentTurn: number;
          turnNumber: number;
          turnEndsAt: string | null;
          phase: TurnPhase;
          status: GameViewDto['game']['status'];
          playMode: GameViewDto['game']['playMode'];
          winnerId: string | null;
          messages: GameMessageDto[];
          opponentPersonaName: string | null;
          opponentPersonaImageUrl: string | null;
          opponentPersonaFocusX: number | null;
          opponentPersonaFocusY: number | null;
          opponentPersonaZoom: number | null;
          ownPersonaName: string | null;
          ownPersonaImageUrl: string | null;
          ownPersonaFocusX: number | null;
          ownPersonaFocusY: number | null;
          ownPersonaZoom: number | null;
          ownPersonaNameLength: number | null;
        }>;
        const turnStarted = payload as Partial<TurnStartedPayload>;
        if (viewLike.messages?.length) {
          setMessages((prev) => mergeMessages(prev, viewLike.messages!));
        }

        const personaPatch = (v: GameViewDto): Partial<GameViewDto> => ({
          opponentPersonaName: viewLike.opponentPersonaName ?? v.opponentPersonaName,
          opponentPersonaImageUrl: viewLike.opponentPersonaImageUrl ?? v.opponentPersonaImageUrl,
          opponentPersonaFocusX: viewLike.opponentPersonaFocusX ?? v.opponentPersonaFocusX,
          opponentPersonaFocusY: viewLike.opponentPersonaFocusY ?? v.opponentPersonaFocusY,
          opponentPersonaZoom: viewLike.opponentPersonaZoom ?? v.opponentPersonaZoom,
          ownPersonaName: viewLike.ownPersonaName ?? v.ownPersonaName,
          ownPersonaImageUrl: viewLike.ownPersonaImageUrl ?? v.ownPersonaImageUrl,
          ownPersonaFocusX: viewLike.ownPersonaFocusX ?? v.ownPersonaFocusX,
          ownPersonaFocusY: viewLike.ownPersonaFocusY ?? v.ownPersonaFocusY,
          ownPersonaZoom: viewLike.ownPersonaZoom ?? v.ownPersonaZoom,
          ownPersonaNameLength: viewLike.ownPersonaNameLength ?? v.ownPersonaNameLength,
        });

        const finished =
          viewLike.status === 'FINISHED' || viewLike.status === 'DRAW';
        if (finished) {
          setView((v) =>
            v && {
              ...v,
              ...personaPatch(v),
              game: {
                ...v.game,
                status: viewLike.status!,
                currentPlayerId: viewLike.currentPlayerId ?? v.game.currentPlayerId,
                currentTurn: viewLike.currentTurn ?? v.game.currentTurn,
                turnEndsAt: viewLike.turnEndsAt ?? v.game.turnEndsAt,
                winnerId: viewLike.winnerId ?? v.game.winnerId,
                playMode: viewLike.playMode ?? v.game.playMode,
              },
              phase: 'wait',
              isMyTurn: false,
            },
          );
          void refresh();
          return;
        }

        setView((v) => {
          if (!v) return v;
          const currentTurn = viewLike.currentTurn ?? turnStarted.turnNumber ?? v.game.currentTurn;
          const currentPlayerId =
            viewLike.currentPlayerId ?? turnStarted.currentPlayerId ?? v.game.currentPlayerId;
          const turnEndsAt = viewLike.turnEndsAt ?? turnStarted.turnEndsAt ?? v.game.turnEndsAt;
          const mergedMessages = viewLike.messages?.length
            ? mergeMessages(v.messages, viewLike.messages)
            : v.messages;
          const status = viewLike.status ?? 'PLAYER_TURN';
          return {
            ...v,
            ...personaPatch(v),
            game: {
              ...v.game,
              status,
              currentPlayerId,
              currentTurn,
              turnEndsAt,
              playMode: viewLike.playMode ?? v.game.playMode,
            },
            messages: mergedMessages,
            phase:
              viewLike.phase ??
              resolveTurnPhase({
                status,
                currentTurn,
                isAsker: isCurrent(v, currentPlayerId),
                messages: mergedMessages,
              }),
            isMyTurn: isCurrent(v, currentPlayerId),
          };
        });
        void refresh();
      },
      onTurnEnding: () => setNotice('Остават броени секунди!'),
      onTurnExpired: () => {
        setNotice('Времето за хода изтече.');
        void refresh();
      },
      onGuessResult: (p: GuessResultPayload) => {
        feedbackId.current += 1;
        setGuessFeedback({ id: feedbackId.current, correct: p.correct, message: p.message });
      },
      onTyping: (p) => {
        const me = meRef.current;
        // Never show a typing indicator for ourselves — only the opponent.
        if (!me || p.playerId === me.playerId || (me.userId && p.playerId === me.userId)) {
          return;
        }
        if (typingClearTimer.current) clearTimeout(typingClearTimer.current);
        setOpponentTyping(Boolean(p.isTyping));
        if (p.isTyping) {
          typingClearTimer.current = setTimeout(() => setOpponentTyping(false), 2500);
        }
      },
      onFinished: () => router.push(`/game/${gameId}/results`),
      onState: () => {
        setOpponentTyping(false);
        void refresh();
      },
    },
  });

  /* ---- polling fallback: fast while offline, slow safety net while connected ---- */
  const online = socket.connected;
  useEffect(() => {
    let stopped = false;
    const tick = () => {
      if (!stopped) void refresh();
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, online ? POLL_ONLINE_MS : POLL_OFFLINE_MS);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(id);
    };
  }, [refresh, online]);

  /* ---- finished → results ---- */
  const status = view?.game.status;
  useEffect(() => {
    if (status === 'FINISHED' || status === 'DRAW') {
      clearActiveMatch();
      router.replace(`/game/${gameId}/results`);
    }
  }, [status, gameId, router]);

  /* ---- actions ---- */
  function send(fn: (text: string) => boolean, text: string): boolean {
    if (!text) return false;
    const sent = fn(text);
    setNotice(sent ? null : NO_SERVER);
    if (sent) {
      // Pull authoritative phase as soon as the server acknowledges via state events
      window.setTimeout(() => void refresh(), 120);
    }
    return sent;
  }
  function endTurn(): boolean {
    const sent = socket.endTurn();
    setNotice(sent ? null : NO_SERVER);
    if (sent) window.setTimeout(() => void refresh(), 120);
    return sent;
  }

  const phase: TurnPhase = view
    ? view.phase ??
      resolveTurnPhase({
        status: view.game.status,
        currentTurn: view.game.currentTurn,
        isAsker: isCurrent(view, view.game.currentPlayerId),
        messages,
      })
    : 'wait';


  /* ---- render ---- */
  if (fatal) {
    return (
      <div className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
        <Logo />
        <h1 className="font-display text-3xl font-bold">Играта не е достъпна</h1>
        <p className="text-muted">{fatal.message}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {(fatal.status === 401 || fatal.status === 403) && (
            <button
              type="button"
              className={buttonClasses('primary', 'md')}
              onClick={() => {
                setFatal(null);
                void refresh();
              }}
            >
              Опитай отново
            </button>
          )}
          <Link href="/play" className={buttonClasses(fatal.status === 401 || fatal.status === 403 ? 'secondary' : 'primary', 'md')}>
            Към игрите
          </Link>
        </div>
      </div>
    );
  }

  const live = status === 'PLAYER_TURN' || status === 'IN_PROGRESS';

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-line bg-bg/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Logo size="sm" href="/play" />
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-muted sm:inline">Стая</span>
            <Badge tone="teal">{view ? formatRoomCode(view.game.roomCode) : '------'}</Badge>
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col px-4 py-5 sm:py-7">
        {!view ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted" aria-live="polite">
            <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
            <p>Зареждане на играта…</p>
          </div>
        ) : (
          <GameBoard
            view={view}
            messages={messages}
            phase={phase}
            live={live}
            connection={connection}
            guessFeedback={guessFeedback}
            notice={notice}
            opponentTyping={opponentTyping}
            onTyping={(isTyping) => {
              socket.sendTyping(isTyping);
            }}
            onQuestion={(t) => send(socket.sendQuestion, t)}
            onAnswer={(t) => send(socket.sendAnswer, t)}
            onGuess={(t) => send(socket.sendGuess, t)}
            onEndTurn={endTurn}
          />

        )}
        {view && !live && status !== 'FINISHED' && status !== 'DRAW' && (
          <p className="mt-4 text-center text-sm text-muted">
            Играта още не е започнала.{' '}
            <Link href={`/room/${view.game.roomCode}`} className="font-semibold text-teal hover:underline">
              Към лобито
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}