import { normalizeGuess } from '@mindtag/game-logic';
import { GAME_CONFIG } from '@mindtag/shared';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loadRoom, requireGame, serializeRoom } from '@/lib/rooms';
import { readySchema } from '@/lib/validation';

export const POST = handle(
  async (request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const user = await requireUser();
    const { code } = await params;
    const { ready, customWordForOpponent } = await parseBody(request, readySchema);

    await prisma.$transaction(async (tx) => {
      const room = await loadRoom(code);
      const game = requireGame(room);
      const me = game.players.find((p) => p.userId === user.id);
      if (!me) throw new ApiError('Не сте в тази стая', 403);
      if (game.status !== 'WAITING' && game.status !== 'READY') {
        throw new ApiError('Играта вече е започнала', 409);
      }

      const isCustom = game.wordMode === 'CUSTOM';
      const word = isCustom ? (customWordForOpponent ?? me.customWordForOpponent) : null;

      if (ready && isCustom) {
        if (!word || !normalizeGuess(word)) {
          throw new ApiError('Въведете дума за опонента', 400);
        }
      }

      const others = game.players.filter((p) => p.id !== me.id);
      const allReady =
        ready && game.players.length === GAME_CONFIG.maxPlayers && others.every((p) => p.isReady);

      if (allReady && isCustom) {
        const opponentWord = others[0]?.customWordForOpponent;
        if (!opponentWord) throw new ApiError('Опонентът не е въвел дума', 409);
        if (normalizeGuess(opponentWord) === normalizeGuess(word ?? '')) {
          throw new ApiError('Думите на двамата играчи трябва да са различни', 409);
        }
      }

      await tx.gamePlayer.update({
        where: { id: me.id },
        data: {
          isReady: ready,
          ...(isCustom && word ? { customWordForOpponent: word } : {}),
        },
      });

      if (allReady) {
        await tx.game.update({ where: { id: game.id }, data: { status: 'READY' } });
      } else if (game.status === 'READY') {
        await tx.game.update({ where: { id: game.id }, data: { status: 'WAITING' } });
      }
    });

    return ok({ room: serializeRoom(await loadRoom(code), user.id) });
  },
);
