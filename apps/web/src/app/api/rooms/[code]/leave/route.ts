import { ApiError, handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadRoom, requireGame } from '@/lib/rooms';

export const POST = handle(
  async (_request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const user = await requireUser();
    const { code } = await params;

    await prisma.$transaction(async (tx) => {
      const room = await loadRoom(code);
      const game = requireGame(room);
      const me = game.players.find((p) => p.userId === user.id);
      if (!me) throw new ApiError('Не сте в тази стая', 403);
      if (game.status !== 'WAITING' && game.status !== 'READY') {
        throw new ApiError('Не можете да напуснете започната игра', 409);
      }

      await tx.gamePlayer.delete({ where: { id: me.id } });
      const remaining = game.players.find((p) => p.id !== me.id);

      if (!remaining) {
        await tx.gameRoom.update({ where: { id: room.id }, data: { status: 'CLOSED' } });
        await tx.game.update({ where: { id: game.id }, data: { status: 'CANCELLED' } });
        return;
      }

      await tx.gamePlayer.update({
        where: { id: remaining.id },
        data: { seat: 0, isHost: true, isReady: false, customPersonaForOpponent: null },
      });
      await tx.gameRoom.update({
        where: { id: room.id },
        data: { status: 'OPEN', hostId: remaining.userId },
      });
      await tx.game.update({ where: { id: game.id }, data: { status: 'WAITING' } });
    });

    return ok({ success: true });
  },
);
