import { GAME_CONFIG } from '@personalities/shared';
import { ApiError, handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadRoom, roomInclude, serializeRoom } from '@/lib/rooms';

/**
 * Re-open the same room for another match with the same players and settings.
 * Finished games stay archived under the room for history.
 */
export const POST = handle(
  async (_request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const user = await requireUser();
    const { code } = await params;
    const room = await loadRoom(code);

    const alreadyOpen = room.games.find((g) => g.status === 'WAITING' || g.status === 'READY');
    if (alreadyOpen) {
      if (!alreadyOpen.players.some((p) => p.userId === user.id)) {
        throw new ApiError('Не участвате в тази стая', 403);
      }
      const freshOpen = await loadRoom(code);
      return ok({ room: serializeRoom(freshOpen, user.id) });
    }

    const previous = room.games.find((g) => g.status === 'FINISHED' || g.status === 'DRAW');
    if (!previous) throw new ApiError('Няма приключила игра за реванш', 404);
    if (!previous.players.some((p) => p.userId === user.id)) {
      throw new ApiError('Не участвате в тази стая', 403);
    }

    const players = [...previous.players].sort((a, b) => a.seat - b.seat);
    if (players.length === 0) throw new ApiError('Няма играчи за реванш', 409);

    await prisma.$transaction(async (tx) => {
      // Serialize rematch creators for this room (avoids twin WAITING games).
      await tx.$executeRaw`SELECT 1 FROM "GameRoom" WHERE id = ${room.id} FOR UPDATE`;

      const existing = await tx.game.findFirst({
        where: { roomId: room.id, status: { in: ['WAITING', 'READY'] } },
        include: { players: true },
      });
      if (existing) {
        if (!existing.players.some((p) => p.userId === user.id)) {
          throw new ApiError('Не участвате в тази стая', 403);
        }
        return;
      }

      await tx.game.create({
        data: {
          roomId: room.id,
          personaMode: room.personaMode,
          playMode: room.playMode,
          categoryId: room.categoryId,
          maxTurns: GAME_CONFIG.maxTurns,
          status: 'WAITING',
          players: {
            create: players.map((p) => ({
              userId: p.userId,
              seat: p.seat,
              nickname: p.nickname,
              isHost: p.isHost,
              isReady: false,
            })),
          },
        },
      });
      await tx.gameRoom.update({
        where: { id: room.id },
        data: { status: players.length >= 2 ? 'FULL' : 'OPEN' },
      });
    });

    const fresh = await prisma.gameRoom.findUniqueOrThrow({
      where: { id: room.id },
      include: roomInclude,
    });
    return ok({ room: serializeRoom(fresh, user.id) });
  },
);
