'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { TurnPhase } from '@mindtag/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { SocketStatus } from '@/hooks/useGameSocket';
import type { GameMessageDto, GameViewDto } from '@/lib/dto';
import { Conversation } from './Conversation';
import { Timer } from './Timer';
import { TurnBanner } from './TurnBanner';

export interface GuessFeedback {
  id: number;
  correct: boolean;
  message: string;
}

/** Callbacks return whether the event reached the game server. */
export interface GameBoardProps {
  view: GameViewDto;
  messages: GameMessageDto[];
  phase: TurnPhase;
  live: boolean;
  connection: SocketStatus;
  guessFeedback: GuessFeedback | null;
  notice: string | null;
  opponentTyping?: boolean;
  onTyping?: (isTyping: boolean) => void;
  onQuestion: (text: string) => boolean;
  onAnswer: (text: string) => boolean;
  onGuess: (text: string) => boolean;
  onEndTurn: () => boolean;
}

const MAX_LEN = 500;

/** Underscore slots for the secret word the viewer must guess. */
function WordSlots({ length }: { length?: number | null }) {
  const count = Math.max(0, length ?? 0);

  if (count === 0) {
    return (
      <p className="font-mono text-2xl tracking-[0.35em] text-ink-soft/50 sm:text-3xl" aria-hidden>
        _ _ _ _ _
      </p>
    );
  }

  return (
    <p
      className="flex flex-wrap justify-end gap-x-2 gap-y-1 font-display text-3xl font-extrabold leading-none text-ink-soft/80 sm:text-4xl"
      aria-label={`${count} букви`}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="inline-grid min-w-[0.85em] place-items-center border-b-2 border-ink-soft/40 pb-0.5"
        >
          _
        </span>
      ))}
    </p>
  );
}

function PlayerChip({ name, you, active }: { name: string; you?: boolean; active: boolean }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors duration-300 ${
        active ? 'border-teal/50 bg-teal/10 text-ink' : 'border-line text-muted'
      }`}
    >
      <span className={`size-2 rounded-full ${active ? 'bg-teal' : 'bg-muted/60'}`} />
      <span className="max-w-[10rem] truncate font-semibold">{name}</span>
      {you && <span className="text-xs text-muted">(ти)</span>}
    </div>
  );
}

function ComposerRow({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  actionLabel,
  variant,
  disabled,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder: string;
  label: string;
  actionLabel: string;
  variant: 'primary' | 'amber';
  disabled: boolean;
  autoFocus?: boolean;
}) {
  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) onSubmit();
  }
  return (
    <form onSubmit={submit} className="flex min-w-0 gap-2">
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={MAX_LEN}
        disabled={disabled}
        autoFocus={autoFocus}
        autoComplete="off"
        className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-white/[0.04] px-3 text-base text-ink placeholder:text-muted/70 transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/25 disabled:opacity-40 sm:px-4"
      />
      <Button type="submit" variant={variant} disabled={disabled || !value.trim()} className="h-12 shrink-0 px-3.5 sm:px-5">
        {actionLabel}
      </Button>
    </form>
  );
}

export function GameBoard({
  view,
  messages,
  phase,
  live,
  connection,
  guessFeedback,
  notice,
  opponentTyping = false,
  onTyping,
  onQuestion,
  onAnswer,
  onGuess,
  onEndTurn,
}: GameBoardProps) {
  const [question, setQuestion] = useState('');
  const [guess, setGuess] = useState('');
  const [answer, setAnswer] = useState('');
  const typingActive = useRef(false);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTypingRef = useRef(onTyping);

  useEffect(() => {
    onTypingRef.current = onTyping;
  }, [onTyping]);

  const { me, opponent, game } = view;
  const opponentName = opponent?.nickname ?? null;
  const canAct = live;
  const playMode = game.playMode ?? 'ALTERNATING';
  const fixedAsker = playMode === 'FIXED_ASKER';

  const isMine = (playerId: string) => playerId === me.playerId || (me.userId !== null && playerId === me.userId);
  const nameFor = (playerId: string) => {
    if (isMine(playerId)) return me.nickname;
    if (opponent && (playerId === opponent.playerId || playerId === opponent.userId)) return opponent.nickname;
    return 'Система';
  };

  const iAmAsking = phase === 'ask';
  const iAmAnswering = phase === 'answer';
  const iAmWaiting = phase === 'wait';

  function setTyping(next: boolean) {
    if (typingActive.current === next) return;
    typingActive.current = next;
    onTypingRef.current?.(next);
  }

  function bumpTyping() {
    setTyping(true);
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    typingStopTimer.current = setTimeout(() => setTyping(false), 1400);
  }

  function stopTyping() {
    if (typingStopTimer.current) {
      clearTimeout(typingStopTimer.current);
      typingStopTimer.current = null;
    }
    setTyping(false);
  }

  const canCompose = iAmAsking || iAmAnswering;

  useEffect(() => {
    if (!canCompose) {
      if (typingStopTimer.current) {
        clearTimeout(typingStopTimer.current);
        typingStopTimer.current = null;
      }
      if (typingActive.current) {
        typingActive.current = false;
        onTypingRef.current?.(false);
      }
    }
    return () => {
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      if (typingActive.current) {
        typingActive.current = false;
        onTypingRef.current?.(false);
      }
    };
  }, [canCompose]);

  function changeComposer(kind: 'question' | 'answer' | 'guess', value: string) {
    if (kind === 'question') setQuestion(value);
    else if (kind === 'answer') setAnswer(value);
    else setGuess(value);
    if (value.trim()) bumpTyping();
    else stopTyping();
  }

  function submitQuestion() {
    stopTyping();
    if (onQuestion(question.trim())) setQuestion('');
  }

  function submitAnswer() {
    stopTyping();
    if (onAnswer(answer.trim())) setAnswer('');
  }

  function submitGuess() {
    stopTyping();
    if (onGuess(guess.trim())) setGuess('');
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-4">
      <section className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="order-2 flex min-w-0 flex-1 flex-col gap-3 sm:order-1 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <PlayerChip name={me.nickname} you active={live && (iAmAsking || iAmAnswering)} />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted">срещу</span>
            <PlayerChip name={opponentName ?? 'Опонент'} active={live && iAmWaiting} />
          </div>
          <TurnBanner
            phase={phase}
            playMode={playMode}
            opponentName={opponentName}
            turnNumber={game.currentTurn}
            maxTurns={game.maxTurns}
            active={live}
          />
        </div>
        <div className="order-1 flex justify-end sm:order-2 sm:shrink-0">
          <Timer endsAt={live ? game.turnEndsAt : null} mine={iAmAsking || iAmAnswering} />
        </div>
      </section>

      <section
        aria-label="Думата на опонента"
        className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-line py-3"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            Думата на {opponentName ?? 'опонента'}
          </p>
          <p className="font-display text-3xl font-extrabold leading-tight text-amber sm:text-4xl">
            {view.opponentWord ?? '• • • • •'}
          </p>
        </div>
        <div className="text-sm text-muted sm:text-right">
          <p>Твоята дума е скрита.</p>
          <div className="mt-1 flex justify-end">
            <WordSlots length={view.ownWordLength} />
          </div>
        </div>
      </section>

      <section
        className="flex h-[min(38dvh,22rem)] min-h-[12rem] flex-col overflow-hidden rounded-2xl border border-line bg-black/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] sm:h-[min(42vh,22rem)] sm:min-h-[14rem]"
        aria-label="Чат на играта"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-3 py-2.5 sm:px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Разговор</p>
          <p className="hidden text-xs text-muted sm:block">
            {fixedAsker ? 'въпрос → отговор · без смяна' : 'въпрос → отговор → смяна'}
          </p>
        </header>
        <div className="min-h-0 flex-1">
          <Conversation
            messages={messages}
            isMine={isMine}
            nameFor={nameFor}
            showTurns
            opponentTyping={live && opponentTyping}
            opponentName={opponentName}
            emptyHint={
              live
                ? iAmAsking
                  ? 'Ти започваш: задай един въпрос.'
                  : 'Изчакай въпроса на опонента.'
                : 'Играта още не е започнала.'
            }
          />
        </div>
      </section>

      <div className="flex min-h-6 shrink-0 flex-wrap items-center justify-between gap-2 text-sm">
        <div aria-live="polite" className="text-muted">
          {iAmWaiting && live && (
            <span className="text-teal">
              {view.isMyTurn ? 'Въпросът е изпратен — чакаме отговор…' : 'Опонентът пита — изчакай…'}
            </span>
          )}
          {notice && <span className="text-amber">{notice}</span>}
        </div>
        <Badge
          tone={connection === 'connected' ? 'teal' : connection === 'idle' ? 'neutral' : 'amber'}
          dot
          pulse={connection !== 'connected'}
        >
          {connection === 'connected'
            ? 'Свързан'
            : connection === 'idle'
              ? 'Свързване…'
              : 'Няма сървър'}
        </Badge>
      </div>

      <section className="flex shrink-0 flex-col gap-2.5 border-t border-line pt-4" aria-label="Съобщения">
        {iAmAsking && (
          <>
            <ComposerRow
              label="Въпрос"
              placeholder="Задай един въпрос…"
              actionLabel="Питай"
              variant="primary"
              value={question}
              onChange={(v) => changeComposer('question', v)}
              disabled={!canAct}
              autoFocus
              onSubmit={submitQuestion}
            />
            <ComposerRow
              label="Отгатване"
              placeholder="Или познай думата…"
              actionLabel="Познай"
              variant="amber"
              value={guess}
              onChange={(v) => changeComposer('guess', v)}
              disabled={!canAct}
              onSubmit={submitGuess}
            />
            {guessFeedback && (
              <p
                key={guessFeedback.id}
                role="status"
                className={`msg-in text-sm font-semibold ${guessFeedback.correct ? 'text-teal' : 'shake text-danger'}`}
              >
                {guessFeedback.message}
              </p>
            )}
            <div className="flex justify-end">
              <Button variant="secondary" size="sm" disabled={!canAct} onClick={() => onEndTurn()}>
                Пропусни хода
              </Button>
            </div>
          </>
        )}

        {iAmAnswering && (
          <ComposerRow
            label="Отговор"
            placeholder={`Отговори на ${opponentName ?? 'опонента'}…`}
            actionLabel="Отговори"
            variant="primary"
            value={answer}
            onChange={(v) => changeComposer('answer', v)}
            disabled={!canAct}
            autoFocus
            onSubmit={submitAnswer}
          />
        )}

        {iAmWaiting && live && (
          <div className="rounded-xl border border-line bg-surface/40 px-4 py-3 text-sm text-muted">
            {fixedAsker
              ? 'Сега не можеш да пишеш — изчакай. Ролите не се разменят.'
              : 'Сега не можеш да пишеш — изчакай. След отговора ролите се разменят.'}
          </div>
        )}
      </section>
    </div>
  );
}
