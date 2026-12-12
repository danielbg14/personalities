import type { PlayMode, TurnPhase } from '@personalities/shared';

interface Props {
  phase: TurnPhase;
  playMode?: PlayMode;
  opponentName: string | null;
  turnNumber: number;
  maxTurns: number;
  /** Game is live; false shows a neutral waiting state. */
  active: boolean;
}

export function TurnBanner({
  phase,
  playMode = 'ALTERNATING',
  opponentName,
  turnNumber,
  maxTurns,
  active,
}: Props) {
  if (!active) {
    return (
      <div className="flex items-center gap-3" aria-live="polite">
        <span className="dot-breathe size-3 rounded-full bg-muted" />
        <p className="font-display text-2xl font-bold text-ink-soft">Изчакване на играта…</p>
      </div>
    );
  }

  const fixed = playMode === 'FIXED_ASKER';

  const title =
    phase === 'ask'
      ? 'Ти питаш'
      : phase === 'answer'
        ? 'Ти отговаряш'
        : `Чакаш ${opponentName ?? 'опонента'}`;

  const subtitle =
    phase === 'ask'
      ? fixed
        ? 'Питай, докато познаеш — после пита опонентът'
        : 'Задай един въпрос и изчакай отговор'
      : phase === 'answer'
        ? fixed
          ? 'Отговори — опонентът продължава да пита'
          : 'Отговори — после е твой ред да питаш'
        : fixed
          ? 'След позната личност ролите се разменят веднъж'
          : 'Изчакай отговора / въпроса, после се сменят ролите';

  const tone = phase === 'ask' ? 'text-teal' : phase === 'answer' ? 'text-amber' : 'text-ink-soft';
  const dot = phase === 'ask' ? 'turn-pulse bg-teal' : phase === 'answer' ? 'turn-pulse bg-amber' : 'dot-breathe bg-muted';

  return (
    <div className="flex items-center gap-4" aria-live="polite">
      <span aria-hidden className={`size-4 shrink-0 rounded-full ${dot}`} />
      <div>
        <p className={`font-display text-xl font-bold leading-tight sm:text-3xl ${tone}`}>{title}</p>
        <p className="text-sm text-muted">
          Ход {turnNumber} от {maxTurns} · {subtitle}
        </p>
      </div>
    </div>
  );
}
