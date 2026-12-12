import type { TurnPhase } from '@personalities/shared';
import type { GameMessageDto } from './dto';

/** Derive Q&A phase for the local player from authoritative game fields. */
export function resolveTurnPhase(input: {
  status: string;
  currentTurn: number;
  isAsker: boolean;
  messages: GameMessageDto[];
}): TurnPhase {
  const { status, currentTurn, isAsker, messages } = input;
  if (status !== 'PLAYER_TURN' && status !== 'IN_PROGRESS') return 'wait';

  const onThisTurn = messages.filter((m) => m.turnNumber === currentTurn);
  const question = onThisTurn.find((m) => m.type === 'QUESTION');
  const hasAnswer =
    !!question &&
    onThisTurn.some(
      (m) => m.type === 'ANSWER' && (!question.createdAt || m.createdAt >= question.createdAt),
    );

  if (!question) return isAsker ? 'ask' : 'wait';
  if (!hasAnswer) return isAsker ? 'wait' : 'answer';
  return isAsker ? 'wait' : 'ask';
}
