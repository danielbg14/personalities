import { handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { matchesPlayer } from '@/lib/personas';

/** Finished / drawn games the current user took part in, newest first. */
export const GET = handle(async () => {
  const user = await requireUser();

  const entries = await prisma.gamePlayer.findMany({
    where: { userId: user.id, game: { status: { in: ['FINISHED', 'DRAW'] } } },
    include: {
      game: {
        include: {
          room: { select: { code: true } },
          players: { orderBy: { seat: 'asc' } },
        },
      },
    },
    orderBy: { game: { endedAt: 'desc' } },
    take: 50,
  });

  const games = entries.map(({ game, ...me }) => {
    const opponent = game.players.find((p) => p.id !== me.id) ?? null;
    const result =
      game.status === 'DRAW' ? 'DRAW' : matchesPlayer(game.winnerId, me) ? 'WIN' : 'LOSS';
    return {
      gameId: game.id,
      roomCode: game.room.code,
      status: game.status,
      result,
      opponentNickname: opponent?.nickname ?? null,
      turns: game.currentTurn,
      endedAt: game.endedAt,
    };
  });

  return ok({ games });
});
