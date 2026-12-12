import type { GameStatus, MessageType, PlayMode, TurnPhase, PersonaSource } from '@personalities/shared';


/** Client-side shapes of the JSON returned by the /api routes (dates arrive as ISO strings). */

export interface PublicUserDto {
  id: string;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  isGuest: boolean;
}

export interface RoomPlayerDto {
  id: string;
  userId: string | null;
  seat: number;
  nickname: string;
  isReady: boolean;
  isHost: boolean;
  hasCustomPersona: boolean;
  customPersonaForOpponent: string | null;
}

export interface RoomDto {
  id: string;
  code: string;
  status: 'OPEN' | 'FULL' | 'IN_GAME' | 'CLOSED';
  hostId: string | null;
  personaMode: PersonaSource;
  playMode: PlayMode;
  categoryId: string | null;
  game: {
    id: string;
    status: GameStatus;
    personaMode: PersonaSource;
    playMode: PlayMode;
    categoryId: string | null;
    currentPlayerId: string | null;
    currentTurn: number;
    maxTurns: number;
    turnEndsAt: string | null;
    winnerId: string | null;
    startedAt: string | null;
    endedAt: string | null;
  } | null;
  players: RoomPlayerDto[];
}

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  personaCount: number;
}

export interface GameMessageDto {
  id: string;
  type: MessageType;
  content: string;
  playerId: string;
  turnId?: string;
  turnNumber?: number;
  createdAt: string;
}

export interface GamePlayerRefDto {
  playerId: string;
  userId: string | null;
  nickname: string;
  seat: number;
}

export interface GameViewDto {
  game: {
    id: string;
    roomCode: string;
    status: GameStatus;
    playMode: PlayMode;
    currentPlayerId: string | null;
    currentTurn: number;
    maxTurns: number;
    turnEndsAt: string | null;
    winnerId: string | null;
    startedAt: string | null;
    endedAt: string | null;
  };
  me: GamePlayerRefDto;
  opponent: GamePlayerRefDto | null;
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
  /** Letter count of the viewer's secret persona (no letters). */
  ownPersonaNameLength: number | null;
  isMyTurn: boolean;
  /** ask = your question; wait = waiting for reply; answer = reply now */
  phase: TurnPhase;
  messages: GameMessageDto[];
}

export interface GameHistoryDto {
  gameId: string;
  status: GameStatus;
  playMode: PlayMode;
  winnerId: string | null;
  endedAt: string | null;
  players: GamePlayerRefDto[];
  personas: {
    playerId: string;
    nickname: string;
    name: string | null;
    imageUrl: string | null;
    imageFocusX: number | null;
    imageFocusY: number | null;
    imageZoom: number | null;
    solvedAtTurn: number | null;
  }[];
  messages: GameMessageDto[];
}

export interface StatisticsDto {
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  totalTurnsToWin: number;
}

export interface ProfileGameDto {
  gameId: string;
  roomCode: string;
  status: GameStatus;
  result: 'WIN' | 'LOSS' | 'DRAW';
  opponentNickname: string | null;
  turns: number;
  endedAt: string | null;
}
