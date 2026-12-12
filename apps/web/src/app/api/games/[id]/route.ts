import { ApiError, handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { resolveTurnPhase } from '@/lib/turn-phase';
import { matchesPlayer, safeDecrypt, STARTED_STATUSES } from '@/lib/words';


/**
 * Public game metadata for the current user.
 * - never returns the viewer's own word (neither encrypted nor plain)
 * - returns the opponent's word in plaintext once the game has started
 */
export const GET = handle(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;

  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      room: { select: { code: true } },
      players: { orderBy: { seat: 'asc' } },
      words: true,
      messages: { orderBy: { createdAt: 'asc' }, take: 500, include: { turn: { select: { turnNumber: true } } } },
    },
  });
  if (!game) throw new ApiError('Играта не е намерена', 404);

  const me = game.players.find((p) => p.userId === user.id);
  if (!me) throw new ApiError('Не участвате в тази игра', 403);
  const opponent = game.players.find((p) => p.id !== me.id) ?? null;

  const started = (STARTED_STATUSES as readonly string[]).includes(game.status);
  const opponentWordRow =
    started && opponent ? game.words.find((w) => matchesPlayer(w.playerId, opponent)) : undefined;
  const myWordRow = started ? game.words.find((w) => matchesPlayer(w.playerId, me)) : undefined;
  const ownSecret = myWordRow ? safeDecrypt(myWordRow.encryptedWord) : null;

  const messages = game.messages.map((m) => ({
    id: m.id,
    type: m.type,
    content: m.content,
    playerId: m.playerId,
    turnId: m.turnId,
    turnNumber: m.turn.turnNumber,
    createdAt: m.createdAt.toISOString(),
  }));

  const isMyTurn = matchesPlayer(game.currentPlayerId, me);

  return ok({
    game: {
      id: game.id,
      roomCode: game.room.code,
      status: game.status,
      playMode: game.playMode,
      currentPlayerId: game.currentPlayerId,
      currentTurn: game.currentTurn,
      maxTurns: game.maxTurns,
      turnEndsAt: game.turnEndsAt,
      winnerId: game.winnerId,
      startedAt: game.startedAt,
      endedAt: game.endedAt,
    },
    me: { playerId: me.id, userId: user.id, nickname: me.nickname, seat: me.seat },
    opponent: opponent && {
      playerId: opponent.id,
      userId: opponent.userId,
      nickname: opponent.nickname,
      seat: opponent.seat,
    },
    opponentWord: opponentWordRow ? safeDecrypt(opponentWordRow.encryptedWord) : null,
    ownWordLength: ownSecret?.length ?? null,
    isMyTurn,
    phase: resolveTurnPhase({
      status: game.status,
      currentTurn: game.currentTurn,
      isAsker: isMyTurn,
      messages,
    }),
    messages,
  });
});
