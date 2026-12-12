export type GameStatus =
  | 'WAITING'
  | 'READY'
  | 'IN_PROGRESS'
  | 'PLAYER_TURN'
  | 'FINISHED'
  | 'DRAW'
  | 'CANCELLED';

export type MessageType = 'QUESTION' | 'ANSWER' | 'SYSTEM' | 'GUESS';

export type TurnEndReason = 'END_TURN' | 'TIMER_EXPIRED' | 'CORRECT_GUESS' | 'GAME_ENDED';

export type PersonaSource = 'RANDOM' | 'CATEGORY' | 'CUSTOM';

/** How turns are handed between players after each Q&A. */
export type PlayMode = 'ALTERNATING' | 'FIXED_ASKER';

/** What the local player should do right now in the Q&A exchange. */
export type TurnPhase = 'ask' | 'wait' | 'answer';


export interface GameMessagePayload {
  id?: string;
  type: MessageType;
  content: string;
  playerId?: string;
  turnId?: string;
  createdAt?: string;
}

export interface GuessResultPayload {
  correct: boolean;
  message: string;
  remainingTime: number;
}

export interface TurnStartedPayload {
  turnNumber: number;
  currentPlayerId: string;
  turnStartedAt: string;
  turnEndsAt: string;
}
