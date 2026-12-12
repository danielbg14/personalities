import type { GameStatus, MessageType } from '@personalities/database';
import type { PlayMode, TurnPhase } from '@personalities/shared';

export interface PublicMessage {
  id: string;
  type: MessageType;
  content: string;
  playerId: string;
  turnId: string;
  turnNumber?: number;
  createdAt: string;
}

export interface PublicPlayer {
  id: string;
  userId: string | null;
  seat: number;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
}

export interface PlayerView {
  gameId: string;
  roomCode: string;
  status: GameStatus;
  playMode: PlayMode;
  currentTurn: number;
  maxTurns: number;
  currentPlayerId: string | null;
  turnStartedAt: string | null;
  turnEndsAt: string | null;
  winnerId: string | null;
  mePlayerId: string;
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
  /** Length of the viewer's secret persona (never the letters) while the game is live. */
  ownPersonaNameLength: number | null;
  /** ask = your turn to question; wait = waiting for reply; answer = reply to their question */
  phase: TurnPhase;
  players: PublicPlayer[];
  messages: PublicMessage[];
  historyUnlocked: boolean;
}

export interface EngineActionResult {
  ok: boolean;
  error?: string;
  guessCorrect?: boolean;
  /** FIXED_ASKER: correct guess handed asking to the opponent. */
  askerSwitched?: boolean;
  finished?: boolean;
  views?: Record<string, PlayerView>;
}
