import type { Server, Socket } from 'socket.io';
import { SOCKET_EVENTS } from '@personalities/shared';
import { freeTextSchema } from '@personalities/shared';
import type { GameEngine } from '../game/engine/GameEngine.js';
import { prisma } from '../services/prisma.js';
import { verifySessionToken } from '../services/session.js';
import type { PlayerView } from '../game/engine/types.js';

type AuthedSocket = Socket & { data: { userId?: string; gameId?: string; playerId?: string } };

function emitViews(
  io: Server,
  views: Record<string, PlayerView> | undefined,
  event: string = SOCKET_EVENTS.SERVER.STATE,
) {
  if (!views) return;
  const seen = new Set<string>();
  for (const [key, view] of Object.entries(views)) {
    if (seen.has(view.mePlayerId)) continue;
    seen.add(view.mePlayerId);
    io.to(`player:${view.mePlayerId}`).emit(event, view);
    // also emit by user id rooms
    void key;
  }
}

export function registerSockets(io: Server, engine: GameEngine) {
  engine.setTimerHandler(async (gameId) => {
    const result = await engine.expireTurn(gameId);
    if (!result.ok) return;
    io.to(`game:${gameId}`).emit(SOCKET_EVENTS.SERVER.TURN_EXPIRED, { gameId });
    emitViews(io, result.views, SOCKET_EVENTS.SERVER.TURN_STARTED);
    if (result.finished) {
      io.to(`game:${gameId}`).emit(SOCKET_EVENTS.SERVER.FINISHED, result.views);
      io.to(`game:${gameId}`).emit(SOCKET_EVENTS.SERVER.HISTORY_UNLOCKED, { gameId });
    }
  });

  io.use(async (socket: AuthedSocket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.cookie
          ?.split(';')
          .map((c) => c.trim())
          .find((c) => c.startsWith('personalities_session='))
          ?.slice('personalities_session='.length) ?? undefined);

      if (!token) return next(new Error('Неоторизиран'));
      const userId = await verifySessionToken(decodeURIComponent(token));
      if (!userId) return next(new Error('Невалидна сесия'));
      socket.data.userId = userId;
      next();
    } catch (error) {
      next(error as Error);
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const userId = socket.data.userId!;

    socket.on('game:join', async (payload: { gameId: string }, ack?: (r: unknown) => void) => {
      const player = await prisma.gamePlayer.findFirst({
        where: { gameId: payload.gameId, userId },
      });
      if (!player) {
        ack?.({ ok: false, error: 'Нямаш достъп до тази игра' });
        return;
      }
      socket.data.gameId = payload.gameId;
      socket.data.playerId = player.id;
      await socket.join(`game:${payload.gameId}`);
      await socket.join(`player:${player.id}`);
      const state = await engine.getStateForUser(payload.gameId, userId);
      socket.emit(SOCKET_EVENTS.SERVER.STATE, state);
      ack?.({ ok: true });
    });

    socket.on('game:start', async (payload: { gameId: string }, ack?: (r: unknown) => void) => {
      const player = await prisma.gamePlayer.findFirst({
        where: { gameId: payload.gameId, userId },
      });
      if (!player?.isHost) {
        ack?.({ ok: false, error: 'Само домакинът може да стартира' });
        return;
      }
      const result = await engine.startGame(payload.gameId);
      if (!result.ok) {
        ack?.({ ok: false, error: result.error });
        return;
      }
      emitViews(io, result.views, SOCKET_EVENTS.SERVER.TURN_STARTED);
      emitViews(io, result.views, SOCKET_EVENTS.SERVER.STATE);
      ack?.({ ok: true });
    });

    socket.on(
      SOCKET_EVENTS.CLIENT.QUESTION,
      async (
        payload: { gameId: string; content: string; clientEventId?: string },
        ack?: (r: unknown) => void,
      ) => {
        const parsed = freeTextSchema.safeParse(payload.content);
        if (!parsed.success) {
          ack?.({ ok: false, error: parsed.error.errors[0]?.message });
          return;
        }
        const result = await engine.askQuestion(
          payload.gameId,
          userId,
          parsed.data,
          payload.clientEventId,
        );
        if (!result.ok) {
          ack?.({ ok: false, error: result.error });
          return;
        }
        // STATE carries full conversation; do not emit PlayerView as MESSAGE
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.STATE);
        ack?.({ ok: true });
      },
    );

    socket.on(
      SOCKET_EVENTS.CLIENT.ANSWER,
      async (
        payload: { gameId: string; content: string; clientEventId?: string },
        ack?: (r: unknown) => void,
      ) => {
        const parsed = freeTextSchema.safeParse(payload.content);
        if (!parsed.success) {
          ack?.({ ok: false, error: parsed.error.errors[0]?.message });
          return;
        }
        const result = await engine.answer(
          payload.gameId,
          userId,
          parsed.data,
          payload.clientEventId,
        );
        if (!result.ok) {
          ack?.({ ok: false, error: result.error });
          return;
        }
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.TURN_STARTED);
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.STATE);
        if (result.finished) {
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.FINISHED, result.views);
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.HISTORY_UNLOCKED, {
            gameId: payload.gameId,
          });
        }
        ack?.({ ok: true });
      },
    );

    socket.on(
      SOCKET_EVENTS.CLIENT.GUESS,
      async (
        payload: { gameId: string; content: string; clientEventId?: string },
        ack?: (r: unknown) => void,
      ) => {
        const parsed = freeTextSchema.safeParse(payload.content);
        if (!parsed.success) {
          ack?.({ ok: false, error: parsed.error.errors[0]?.message });
          return;
        }
        const result = await engine.guess(
          payload.gameId,
          userId,
          parsed.data,
          payload.clientEventId,
        );
        if (!result.ok) {
          ack?.({ ok: false, error: result.error });
          return;
        }
        const view = result.views ? Object.values(result.views)[0] : null;
        const guessMessage = !result.guessCorrect
          ? 'Не е правилно!'
          : result.askerSwitched
            ? 'Правилно! Сега опонентът пита.'
            : 'Правилно!';
        io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.GUESS_RESULT, {
          correct: Boolean(result.guessCorrect),
          message: guessMessage,
          remainingTime: engine.remainingTime(view?.turnEndsAt),
        });
        if (result.askerSwitched) {
          emitViews(io, result.views, SOCKET_EVENTS.SERVER.TURN_STARTED);
        }
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.STATE);
        if (result.finished) {
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.FINISHED, result.views);
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.HISTORY_UNLOCKED, {
            gameId: payload.gameId,
          });
        }
        ack?.({ ok: true, correct: result.guessCorrect });
      },
    );

    socket.on(
      SOCKET_EVENTS.CLIENT.END_TURN,
      async (payload: { gameId: string }, ack?: (r: unknown) => void) => {
        const result = await engine.endTurn(payload.gameId, userId);
        if (!result.ok) {
          ack?.({ ok: false, error: result.error });
          return;
        }
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.TURN_STARTED);
        emitViews(io, result.views, SOCKET_EVENTS.SERVER.STATE);
        if (result.finished) {
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.FINISHED, result.views);
          io.to(`game:${payload.gameId}`).emit(SOCKET_EVENTS.SERVER.HISTORY_UNLOCKED, {
            gameId: payload.gameId,
          });
        }
        ack?.({ ok: true });
      },
    );

    socket.on(SOCKET_EVENTS.CLIENT.REQUEST_STATE, async (payload: { gameId: string }) => {
      const state = await engine.getStateForUser(payload.gameId, userId);
      socket.emit(SOCKET_EVENTS.SERVER.STATE, state);
    });

    socket.on(
      SOCKET_EVENTS.CLIENT.TYPING,
      (payload: { gameId: string; isTyping?: boolean }) => {
        const gameId = payload.gameId || socket.data.gameId;
        const playerId = socket.data.playerId;
        // Only relay typing for the game this socket actually joined.
        if (!gameId || !playerId || socket.data.gameId !== gameId) return;
        if (!socket.rooms.has(`game:${gameId}`)) return;
        socket.to(`game:${gameId}`).emit(SOCKET_EVENTS.SERVER.TYPING, {
          gameId,
          playerId,
          isTyping: Boolean(payload.isTyping),
        });
      },
    );

    socket.on(SOCKET_EVENTS.CLIENT.RECONNECT, async (payload: { gameId: string }) => {
      const player = await prisma.gamePlayer.findFirst({
        where: { gameId: payload.gameId, userId },
      });
      if (!player) return;
      await socket.join(`game:${payload.gameId}`);
      await socket.join(`player:${player.id}`);
      const state = await engine.getStateForUser(payload.gameId, userId);
      socket.emit(SOCKET_EVENTS.SERVER.STATE, state);
    });
  });
}
