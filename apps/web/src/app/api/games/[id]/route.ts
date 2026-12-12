import { ApiError, handle, ok } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { resolveTurnPhase } from '@/lib/turn-phase';
import { FINISHED_STATUSES, matchesPlayer, safeDecrypt, STARTED_STATUSES } from '@/lib/personas';

/**
 * Public game metadata for the current user.
 * Opponent persona (name + image) once started; own persona only after finish.
 */
export const GET = handle(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;

  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      room: { select: { code: true } },
      players: { orderBy: { seat: 'asc' } },
      personas: true,
      messages: { orderBy: { createdAt: 'asc' }, take: 500, include: { turn: { select: { turnNumber: true } } } },
    },
  });
  if (!game) throw new ApiError('Играта не е намерена', 404);

  const me = game.players.find((p) => p.userId === user.id);
  if (!me) throw new ApiError('Не участвате в тази игра', 403);
  const opponent = game.players.find((p) => p.id !== me.id) ?? null;

  const started = (STARTED_STATUSES as readonly string[]).includes(game.status);
  const finished = (FINISHED_STATUSES as readonly string[]).includes(game.status);
  const opponentRow =
    started && opponent ? game.personas.find((w) => matchesPlayer(w.playerId, opponent)) : undefined;
  const myRow = started ? game.personas.find((w) => matchesPlayer(w.playerId, me)) : undefined;
  const ownSecret = myRow ? safeDecrypt(myRow.encryptedName) : null;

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
    opponentPersonaName: opponentRow ? safeDecrypt(opponentRow.encryptedName) : null,
    opponentPersonaImageUrl: opponentRow?.imageUrl ?? null,
    opponentPersonaFocusX: opponentRow?.imageFocusX ?? null,
    opponentPersonaFocusY: opponentRow?.imageFocusY ?? null,
    opponentPersonaZoom: opponentRow?.imageZoom ?? null,
    ownPersonaName: finished ? ownSecret : null,
    ownPersonaImageUrl: finished ? (myRow?.imageUrl ?? null) : null,
    ownPersonaFocusX: finished ? (myRow?.imageFocusX ?? null) : null,
    ownPersonaFocusY: finished ? (myRow?.imageFocusY ?? null) : null,
    ownPersonaZoom: finished ? (myRow?.imageZoom ?? null) : null,
    ownPersonaNameLength: ownSecret?.length ?? null,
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