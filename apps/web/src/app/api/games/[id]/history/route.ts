import { ApiError, handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { FINISHED_STATUSES, matchesPlayer, safeDecrypt } from '@/lib/personas';

/** Full archive (conversation + both secret personas). Only after FINISHED or DRAW. */
export const GET = handle(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;

  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      players: { orderBy: { seat: 'asc' } },
      personas: true,
      messages: { orderBy: { createdAt: 'asc' }, include: { turn: { select: { turnNumber: true } } } },
    },
  });
  if (!game) throw new ApiError('Играта не е намерена', 404);
  if (!game.players.some((p) => p.userId === user.id)) throw new ApiError('Не участвате в тази игра', 403);
  if (!(FINISHED_STATUSES as readonly string[]).includes(game.status)) {
    throw new ApiError('Историята се отключва след края на играта', 403);
  }

  return ok({
    gameId: game.id,
    status: game.status,
    playMode: game.playMode,
    winnerId: game.winnerId,
    endedAt: game.endedAt,
    players: game.players.map((p) => ({ playerId: p.id, userId: p.userId, nickname: p.nickname, seat: p.seat })),
    personas: game.players.map((p) => {
      const row = game.personas.find((w) => matchesPlayer(w.playerId, p));
      return {
        playerId: p.id,
        nickname: p.nickname,
        name: row ? safeDecrypt(row.encryptedName) : null,
        imageUrl: row?.imageUrl ?? null,
        imageFocusX: row?.imageFocusX ?? null,
        imageFocusY: row?.imageFocusY ?? null,
        imageZoom: row?.imageZoom ?? null,
        solvedAtTurn: row?.solvedAtTurn ?? null,
      };
    }),
    messages: game.messages.map((m) => ({
      id: m.id,
      type: m.type,
      content: m.content,
      playerId: m.playerId,
      turnId: m.turnId,
      turnNumber: m.turn.turnNumber,
      createdAt: m.createdAt,
    })),
  });
});