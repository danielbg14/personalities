import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadRoom, requireGame, resolveWordSettings, serializeRoom } from '@/lib/rooms';
import { roomSettingsSchema } from '@/lib/validation';

export const POST = handle(
  async (request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const user = await requireUser();
    const { code } = await params;
    const body = await parseBody(request, roomSettingsSchema);

    const room = await loadRoom(code);
    const game = requireGame(room);
    if (room.hostId !== user.id) throw new ApiError('Само домакинът може да променя настройките', 403);
    if (game.status !== 'WAITING') throw new ApiError('Настройките не могат да се променят сега', 409);

    const { wordMode, categoryId } = await resolveWordSettings(body.wordMode, body.categoryId);
    const playMode = body.playMode;

    await prisma.$transaction([
      prisma.gameRoom.update({ where: { id: room.id }, data: { wordMode, playMode, categoryId } }),
      prisma.game.update({ where: { id: game.id }, data: { wordMode, playMode, categoryId } }),
      prisma.gamePlayer.updateMany({
        where: { gameId: game.id },
        data: { isReady: false, customWordForOpponent: null },
      }),
    ]);

    return ok({ room: serializeRoom(await loadRoom(code), user.id) });
  },
);
