'use client';

import { useEffect, useRef } from 'react';
import type { GameMessageDto } from '@/lib/dto';
import { formatTimeOfDay } from '@/lib/format';

interface Props {
  messages: GameMessageDto[];
  /** Returns true if the sender belongs to the viewer. */
  isMine: (playerId: string) => boolean;
  nameFor: (playerId: string) => string;
  emptyHint?: string;
  /** Auto-scroll to newest message (live game). */
  follow?: boolean;
  /** Show a "turn N" divider whenever turnNumber changes. */
  showTurns?: boolean;
  /** Opponent is currently typing in their composer. */
  opponentTyping?: boolean;
  opponentName?: string | null;
}

const KIND_LABEL = { QUESTION: 'Въпрос', ANSWER: 'Отговор', GUESS: 'Опит', SYSTEM: '' } as const;

function TypingDots({ name }: { name: string }) {
  return (
    <li className="msg-in flex max-w-[85%] flex-col gap-1 items-start self-start" aria-live="polite">
      <p className="px-1 text-xs text-muted">{name} пише…</p>
      <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface-2 px-4 py-3">
        <span className="typing-dot size-1.5 rounded-full bg-muted" style={{ animationDelay: '0ms' }} />
        <span className="typing-dot size-1.5 rounded-full bg-muted" style={{ animationDelay: '160ms' }} />
        <span className="typing-dot size-1.5 rounded-full bg-muted" style={{ animationDelay: '320ms' }} />
      </div>
    </li>
  );
}

export function Conversation({
  messages,
  isMine,
  nameFor,
  emptyHint,
  follow = true,
  showTurns = false,
  opponentTyping = false,
  opponentName,
}: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const count = messages.length;

  useEffect(() => {
    if (!follow || (count === 0 && !opponentTyping)) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [count, follow, opponentTyping]);

  const empty = count === 0 && !opponentTyping;

  return (
    <div ref={scrollerRef} className="scrollbar-slim h-full overflow-y-auto px-3 py-3">
      {empty ? (
        <div className="grid h-full min-h-[10rem] place-items-center px-4 text-center">
          <p className="max-w-xs text-sm text-muted">
            {emptyHint ?? 'Разговорът още не е започнал. Първият въпрос е твой!'}
          </p>
        </div>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Разговор" aria-live={follow ? 'polite' : undefined}>
          {messages.map((m, i) => {
            const divider = showTurns && m.turnNumber !== undefined && m.turnNumber !== messages[i - 1]?.turnNumber;

            if (m.type === 'SYSTEM') {
              return (
                <li key={m.id} className="msg-in py-1 text-center text-xs font-medium uppercase tracking-widest text-muted">
                  {m.content}
                </li>
              );
            }

            const mine = isMine(m.playerId);
            const guess = m.type === 'GUESS';
            const bubble = guess
              ? 'border-amber/50 bg-amber/15 text-amber'
              : mine
                ? 'border-teal/30 bg-teal/10 text-ink'
                : 'border-line bg-surface-2 text-ink-soft';

            return (
              <li key={m.id} className="flex flex-col gap-3">
                {divider && (
                  <div
                    className="flex items-center gap-3 pt-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted"
                    aria-hidden
                  >
                    <span className="h-px flex-1 bg-line" />
                    Ход {m.turnNumber}
                    <span className="h-px flex-1 bg-line" />
                  </div>
                )}
                <div
                  className={`msg-in flex max-w-[85%] flex-col gap-1 ${mine ? 'items-end self-end' : 'items-start self-start'}`}
                >
                  <p className="px-1 text-xs text-muted">
                    {nameFor(m.playerId)} · <span className={guess ? 'text-amber' : ''}>{KIND_LABEL[m.type]}</span>
                    {m.createdAt && <span className="ml-1 opacity-70">{formatTimeOfDay(m.createdAt)}</span>}
                  </p>
                  <div
                    className={`rounded-2xl border px-4 py-2.5 leading-snug break-words ${bubble} ${
                      mine ? 'rounded-br-md' : 'rounded-bl-md'
                    } ${guess ? 'font-display text-lg font-bold' : ''}`}
                  >
                    {m.content}
                  </div>
                </div>
              </li>
            );
          })}
          {opponentTyping && <TypingDots name={opponentName ?? 'Опонентът'} />}
        </ol>
      )}
    </div>
  );
}
