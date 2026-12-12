import { ApiError, handle, ok } from '@/lib/api';
import { isUniqueViolation, requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadRoom, requireGame, serializeRoom } from '@/lib/rooms';
import { GAME_CONFIG } from '@personalities/shared';

export const POST = handle(
  async (_request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const user = await requireUser();
    const { code } = await params;
    const room = await loadRoom(code);
    const game = requireGame(room);

    if (game.players.some((p) => p.userId === user.id)) {
      return ok({ room: serializeRoom(room, user.id) });
    }
    if (room.status === 'CLOSED' || game.status === 'CANCELLED') {
      throw new ApiError('Стаята е затворена', 409);
    }
    if (room.status === 'IN_GAME' || (game.status !== 'WAITING' && game.status !== 'READY')) {
      throw new ApiError('Играта вече е започнала', 409);
    }
    if (game.players.length >= GAME_CONFIG.maxPlayers) {
      throw new ApiError('Стаята е пълна', 409);
    }

    const taken = new Set(game.players.map((p) => p.seat));
    const seat = [0, 1].find((s) => !taken.has(s)) ?? 1;

    try {
      await prisma.$transaction([
        prisma.gamePlayer.create({
          data: { gameId: game.id, userId: user.id, seat, nickname: user.username },
        }),
        prisma.gameRoom.update({ where: { id: room.id }, data: { status: 'FULL' } }),
      ]);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ApiError('Стаята е пълна', 409);
      throw e;
    }

    return ok({ room: serializeRoom(await loadRoom(code), user.id) });
  },
);
