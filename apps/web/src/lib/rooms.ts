import type { Prisma } from '@personalities/database';
import { roomCodeSchema } from '@personalities/shared';
import { ApiError } from './api';
import { prisma } from './prisma';

const LOBBY_ACTIVE = new Set(['WAITING', 'READY', 'PLAYER_TURN', 'IN_PROGRESS']);

export const roomInclude = {
  games: {
    orderBy: { createdAt: 'desc' },
    include: { players: { orderBy: { seat: 'asc' } } },
  },
} satisfies Prisma.GameRoomInclude;

export type RoomWithGame = Prisma.GameRoomGetPayload<{ include: typeof roomInclude }>;
export type RoomGame = RoomWithGame['games'][number];

/** Prefer the live/lobby game; otherwise the most recent finished one. */
export function pickLobbyGame(room: RoomWithGame): RoomGame | null {
  return room.games.find((g) => LOBBY_ACTIVE.has(g.status)) ?? room.games[0] ?? null;
}

export async function loadRoom(code: string): Promise<RoomWithGame> {
  const parsed = roomCodeSchema.safeParse(code);
  const room = parsed.success
    ? await prisma.gameRoom.findUnique({ where: { code: parsed.data }, include: roomInclude })
    : null;
  if (!room) throw new ApiError('Стаята не е намерена', 404);
  return room;
}

export function requireGame(room: RoomWithGame): RoomGame {
  const game = pickLobbyGame(room);
  if (!game) throw new ApiError('Стаята не е намерена', 404);
  return game;
}

export function serializeRoom(room: RoomWithGame, viewerId?: string | null) {
  const game = pickLobbyGame(room);
  return {
    id: room.id,
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    personaMode: room.personaMode,
    playMode: room.playMode,
    categoryId: room.categoryId,
    game: game && {
      id: game.id,
      status: game.status,
      personaMode: game.personaMode,
      playMode: game.playMode,
      categoryId: game.categoryId,
      currentPlayerId: game.currentPlayerId,
      currentTurn: game.currentTurn,
      maxTurns: game.maxTurns,
      turnEndsAt: game.turnEndsAt,
      winnerId: game.winnerId,
      startedAt: game.startedAt,
      endedAt: game.endedAt,
    },
    players:
      game?.players.map((p) => ({
        id: p.id,
        userId: p.userId,
        seat: p.seat,
        nickname: p.nickname,
        isReady: p.isReady,
        isHost: p.isHost,
        hasCustomPersona: p.customPersonaForOpponent !== null,
        customPersonaForOpponent: viewerId && p.userId === viewerId ? p.customPersonaForOpponent : null,
      })) ?? [],
  };
}

export async function resolveWordSettings(
  personaMode: 'RANDOM' | 'CATEGORY' | 'CUSTOM',
  categoryId: string | null | undefined,
): Promise<{ personaMode: typeof personaMode; categoryId: string | null }> {
  if (personaMode !== 'CATEGORY') return { personaMode, categoryId: null };
  if (!categoryId) throw new ApiError('Изберете категория', 400);
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) throw new ApiError('Категорията не е намерена', 404);
  return { personaMode, categoryId: category.id };
}
