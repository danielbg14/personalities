import type { PrismaClient, TurnEndReason } from '@personalities/database';
import {
  computeTurnEndsAt,
  decryptWord,
  isCorrectGuess,
  remainingTurnMs,
  shouldDrawAfterTurn,
} from '@personalities/game-logic';
import { GAME_CONFIG } from '@personalities/shared';
import { config } from '../../config.js';
import { assignPersonas } from '../personas/assign.js';
import type { EngineActionResult, PlayerView } from './types.js';
import { buildPlayerView, loadGameBundle } from './view.js';

type TimerCallback = (gameId: string) => void;

export class GameEngine {
  private timers = new Map<string, NodeJS.Timeout>();
  private processedEvents = new Map<string, number>();
  private advanceChains = new Map<string, Promise<unknown>>();
  private onTimerExpired: TimerCallback | null = null;

  constructor(private readonly prisma: PrismaClient) {}

  /** Serialize advanceTurn per game so answer + timer cannot race in-process. */
  private async withAdvanceLock<T>(gameId: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.advanceChains.get(gameId) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = previous.catch(() => undefined).then(() => gate);
    this.advanceChains.set(gameId, chained);
    await previous.catch(() => undefined);
    try {
      return await fn();
    } finally {
      release();
      if (this.advanceChains.get(gameId) === chained) this.advanceChains.delete(gameId);
    }
  }

  setTimerHandler(handler: TimerCallback) {
    this.onTimerExpired = handler;
  }

  private rememberEvent(key: string): boolean {
    const now = Date.now();
    for (const [k, ts] of this.processedEvents) {
      if (now - ts > 10 * 60_000) this.processedEvents.delete(k);
    }
    if (this.processedEvents.has(key)) return false;
    this.processedEvents.set(key, now);
    return true;
  }

  private clearTimer(gameId: string) {
    const t = this.timers.get(gameId);
    if (t) clearTimeout(t);
    this.timers.delete(gameId);
  }

  private armTimer(gameId: string, endsAt: Date) {
    this.clearTimer(gameId);
    const delay = Math.max(0, endsAt.getTime() - Date.now());
    const handle = setTimeout(() => {
      this.timers.delete(gameId);
      this.onTimerExpired?.(gameId);
    }, delay + 25);
    this.timers.set(gameId, handle);
  }

  private async viewsForGame(gameId: string): Promise<Record<string, PlayerView>> {
    const game = await loadGameBundle(this.prisma, gameId);
    if (!game) return {};
    const views: Record<string, PlayerView> = {};
    for (const p of game.players) {
      views[p.id] = buildPlayerView(game, p.id);
      if (p.userId) views[p.userId] = views[p.id]!;
    }
    return views;
  }

  private async getPlayer(gameId: string, userId: string) {
    return this.prisma.gamePlayer.findFirst({ where: { gameId, userId } });
  }

  async getStateForUser(gameId: string, userId: string): Promise<PlayerView | null> {
    const player = await this.getPlayer(gameId, userId);
    if (!player) return null;
    const game = await loadGameBundle(this.prisma, gameId);
    if (!game) return null;
    return buildPlayerView(game, player.id);
  }

  async startGame(gameId: string): Promise<EngineActionResult> {
    const game = await this.prisma.game.findUnique({
      where: { id: gameId },
      include: { players: true, room: true },
    });
    if (!game) return { ok: false, error: 'Играта не е намерена' };
    if (game.status !== 'READY' && game.status !== 'WAITING') {
      return { ok: false, error: 'Играта вече е стартирана' };
    }
    if (game.players.length !== 2 || !game.players.every((p) => p.isReady)) {
      return { ok: false, error: 'И двамата играчи трябва да са готови' };
    }

    await assignPersonas(this.prisma, gameId);

    const starter = game.players[Math.floor(Math.random() * game.players.length)]!;
    const startedAt = new Date();
    const endsAt = computeTurnEndsAt(startedAt, GAME_CONFIG.turnDurationMs);

    await this.prisma.$transaction(async (tx) => {
      await tx.gameTurn.create({
        data: {
          gameId,
          playerId: starter.id,
          turnNumber: 1,
          startedAt,
        },
      });
      await tx.game.update({
        where: { id: gameId },
        data: {
          status: 'PLAYER_TURN',
          currentPlayerId: starter.id,
          currentTurn: 1,
          turnStartedAt: startedAt,
          turnEndsAt: endsAt,
          startedAt,
        },
      });
      await tx.gameRoom.update({
        where: { id: game.roomId },
        data: { status: 'IN_GAME' },
      });
    });

    this.armTimer(gameId, endsAt);
    return { ok: true, views: await this.viewsForGame(gameId) };
  }

  private async assertActiveTurn(gameId: string, actorPlayerId: string, needActive: boolean) {
    const game = await this.prisma.game.findUniqueOrThrow({ where: { id: gameId } });
    if (game.status !== 'PLAYER_TURN') {
      return { game, error: 'Няма активен ход' as string | null };
    }
    if (game.turnEndsAt && game.turnEndsAt.getTime() <= Date.now()) {
      return { game, error: 'Времето за хода изтече' as string | null };
    }
    if (needActive && game.currentPlayerId !== actorPlayerId) {
      return { game, error: 'Не е твой ход' as string | null };
    }
    if (!needActive && game.currentPlayerId === actorPlayerId) {
      return { game, error: 'Чака се отговор от противника' as string | null };
    }
    return { game, error: null };
  }

  private async currentTurnRow(gameId: string, turnNumber: number) {
    return this.prisma.gameTurn.findUniqueOrThrow({
      where: { gameId_turnNumber: { gameId, turnNumber } },
    });
  }

  async askQuestion(
    gameId: string,
    userId: string,
    content: string,
    clientEventId?: string,
  ): Promise<EngineActionResult> {
    if (clientEventId && !this.rememberEvent(`${gameId}:${clientEventId}`)) {
      return { ok: true, views: await this.viewsForGame(gameId) };
    }
    const player = await this.getPlayer(gameId, userId);
    if (!player) return { ok: false, error: 'Не си в тази игра' };
    const { game, error } = await this.assertActiveTurn(gameId, player.id, true);
    if (error) return { ok: false, error };

    const turn = await this.currentTurnRow(gameId, game.currentTurn);
    const alreadyAsked = await this.prisma.gameMessage.findFirst({
      where: { gameId, turnId: turn.id, type: 'QUESTION' },
    });
    if (alreadyAsked) {
      return { ok: false, error: 'В един ход можеш да зададеш само един въпрос' };
    }

    await this.prisma.gameMessage.create({
      data: {
        gameId,
        turnId: turn.id,
        playerId: player.id,
        type: 'QUESTION',
        content,
        clientEventId: clientEventId ?? null,
      },
    });
    return { ok: true, views: await this.viewsForGame(gameId) };
  }

  async answer(
    gameId: string,
    userId: string,
    content: string,
    clientEventId?: string,
  ): Promise<EngineActionResult> {
    if (clientEventId && !this.rememberEvent(`${gameId}:${clientEventId}`)) {
      return { ok: true, views: await this.viewsForGame(gameId) };
    }
    const player = await this.getPlayer(gameId, userId);
    if (!player) return { ok: false, error: 'Не си в тази игра' };
    const { game, error } = await this.assertActiveTurn(gameId, player.id, false);
    if (error) return { ok: false, error };

    const turn = await this.currentTurnRow(gameId, game.currentTurn);
    const lastQuestion = await this.prisma.gameMessage.findFirst({
      where: { gameId, turnId: turn.id, type: 'QUESTION' },
      orderBy: { createdAt: 'desc' },
    });
    if (!lastQuestion) return { ok: false, error: 'Няма въпрос, на който да отговориш' };

    const answered = await this.prisma.gameMessage.findFirst({
      where: {
        gameId,
        turnId: turn.id,
        type: 'ANSWER',
        createdAt: { gt: lastQuestion.createdAt },
      },
    });
    if (answered) return { ok: false, error: 'Вече си отговорил на последния въпрос' };

    await this.prisma.gameMessage.create({
      data: {
        gameId,
        turnId: turn.id,
        playerId: player.id,
        type: 'ANSWER',
        content,
        clientEventId: clientEventId ?? null,
      },
    });

    // One question ↔ one answer, then the asker yields the turn
    const advanced = await this.advanceTurn(gameId, 'END_TURN');
    return {
      ok: true,
      finished: advanced.finished,
      views: advanced.views ?? (await this.viewsForGame(gameId)),
    };
  }

  async guess(
    gameId: string,
    userId: string,
    content: string,
    clientEventId?: string,
  ): Promise<EngineActionResult> {
    if (clientEventId && !this.rememberEvent(`${gameId}:${clientEventId}`)) {
      return { ok: true, views: await this.viewsForGame(gameId) };
    }
    const player = await this.getPlayer(gameId, userId);
    if (!player) return { ok: false, error: 'Не си в тази игра' };
    const { game, error } = await this.assertActiveTurn(gameId, player.id, true);
    if (error) return { ok: false, error };

    const myWord = await this.prisma.gamePersona.findUnique({
      where: { gameId_playerId: { gameId, playerId: player.id } },
    });
    if (!myWord) return { ok: false, error: 'Липсва тайна личност' };
    const secret = decryptWord(myWord.encryptedName, config.personaEncryptionKey);
    const correct = isCorrectGuess(secret, content);

    const turn = await this.currentTurnRow(gameId, game.currentTurn);
    await this.prisma.gameMessage.create({
      data: {
        gameId,
        turnId: turn.id,
        playerId: player.id,
        type: 'GUESS',
        content,
        clientEventId: clientEventId ?? null,
      },
    });

    if (correct) {
      if (game.playMode === 'FIXED_ASKER') {
        return this.resolveFixedAskerGuess(gameId, player.id, game.currentTurn);
      }
      await this.finishGame(gameId, player.id, 'CORRECT_GUESS');
      return {
        ok: true,
        guessCorrect: true,
        finished: true,
        views: await this.viewsForGame(gameId),
      };
    }

    return {
      ok: true,
      guessCorrect: false,
      views: await this.viewsForGame(gameId),
    };
  }

  /** First correct guess → opponent becomes asker; second → compare turns and finish. */
  private async resolveFixedAskerGuess(
    gameId: string,
    guesserPlayerId: string,
    turnNumber: number,
  ): Promise<EngineActionResult> {
    return this.withAdvanceLock(gameId, async () => {
      const startedAt = new Date();
      const endsAt = computeTurnEndsAt(startedAt, GAME_CONFIG.turnDurationMs);

      const step = await this.prisma.$transaction(async (tx) => {
        const game = await tx.game.findUniqueOrThrow({
          where: { id: gameId },
          include: {
            players: { orderBy: { seat: 'asc' } },
            personas: true,
          },
        });
        if (game.status !== 'PLAYER_TURN' || game.currentTurn !== turnNumber || game.currentPlayerId !== guesserPlayerId) {
          return { kind: 'reject' as const, error: 'Ходът вече е приключил' };
        }

        const guesser = game.players.find((p) => p.id === guesserPlayerId);
        if (!guesser) return { kind: 'reject' as const, error: 'Не си в тази игра' };

        await tx.gamePersona.update({
          where: { gameId_playerId: { gameId, playerId: guesserPlayerId } },
          data: { solvedAtTurn: turnNumber },
        });

        // Same CAS as advanceTurn — loses cleanly to a concurrent expireTurn.
        const closed = await tx.gameTurn.updateMany({
          where: { gameId, turnNumber, endedAt: null },
          data: { endedAt: startedAt, endReason: 'CORRECT_GUESS' },
        });
        if (closed.count !== 1) {
          return { kind: 'reject' as const, error: 'Ходът вече е приключил' };
        }

        const opponent = game.players.find((p) => p.id !== guesserPlayerId);
        if (!opponent) {
          return { kind: 'finish' as const, winnerId: guesserPlayerId };
        }

        const opponentPersonaName = game.personas.find((w) => w.playerId === opponent.id);
        // Opponent has not guessed yet → hand them the asking role.
        if (opponentPersonaName?.solvedAtTurn == null) {
          if (shouldDrawAfterTurn(turnNumber, game.maxTurns)) {
            return { kind: 'finish' as const, winnerId: guesserPlayerId };
          }

          const turnRow = await tx.gameTurn.findUniqueOrThrow({
            where: { gameId_turnNumber: { gameId, turnNumber } },
          });
          const nextTurn = turnNumber + 1;
          await tx.gameMessage.create({
            data: {
              gameId,
              turnId: turnRow.id,
              playerId: guesserPlayerId,
              type: 'SYSTEM',
              content: `${guesser.nickname} позна! Сега пита ${opponent.nickname}.`,
            },
          });
          await tx.gameTurn.create({
            data: {
              gameId,
              playerId: opponent.id,
              turnNumber: nextTurn,
              startedAt,
            },
          });
          const advanced = await tx.game.updateMany({
            where: { id: gameId, currentTurn: turnNumber, status: 'PLAYER_TURN' },
            data: {
              currentPlayerId: opponent.id,
              currentTurn: nextTurn,
              turnStartedAt: startedAt,
              turnEndsAt: endsAt,
              status: 'PLAYER_TURN',
            },
          });
          if (advanced.count !== 1) {
            return { kind: 'reject' as const, error: 'Ходът вече е приключил' };
          }
          return { kind: 'switched' as const };
        }

        // Both have guessed — fewer asker-turns wins.
        return {
          kind: 'compare' as const,
          firstId: opponent.id,
          firstTurns: opponentPersonaName.solvedAtTurn,
          secondId: guesserPlayerId,
          secondTurns: turnNumber - opponentPersonaName.solvedAtTurn,
        };
      });

      if (step.kind === 'reject') {
        return {
          ok: false,
          error: step.error,
          guessCorrect: true,
          views: await this.viewsForGame(gameId),
        };
      }

      if (step.kind === 'switched') {
        this.armTimer(gameId, endsAt);
        return {
          ok: true,
          guessCorrect: true,
          askerSwitched: true,
          finished: false,
          views: await this.viewsForGame(gameId),
        };
      }

      if (step.kind === 'finish') {
        await this.finishGame(gameId, step.winnerId, 'CORRECT_GUESS');
      } else if (step.firstTurns < step.secondTurns) {
        await this.finishGame(gameId, step.firstId, 'CORRECT_GUESS');
      } else if (step.secondTurns < step.firstTurns) {
        await this.finishGame(gameId, step.secondId, 'CORRECT_GUESS');
      } else {
        await this.finishDraw(gameId);
      }

      return {
        ok: true,
        guessCorrect: true,
        finished: true,
        views: await this.viewsForGame(gameId),
      };
    });
  }

  async endTurn(gameId: string, userId: string): Promise<EngineActionResult> {
    const player = await this.getPlayer(gameId, userId);
    if (!player) return { ok: false, error: 'Не си в тази игра' };
    const { error } = await this.assertActiveTurn(gameId, player.id, true);
    if (error) return { ok: false, error };
    return this.advanceTurn(gameId, 'END_TURN');
  }

  async expireTurn(gameId: string): Promise<EngineActionResult> {
    const game = await this.prisma.game.findUnique({ where: { id: gameId } });
    if (!game || game.status !== 'PLAYER_TURN') return { ok: false, error: 'Няма активен ход' };
    if (game.turnEndsAt && game.turnEndsAt.getTime() > Date.now() + 500) {
      return { ok: false, error: 'Ходът още не е изтекъл' };
    }
    return this.advanceTurn(gameId, 'TIMER_EXPIRED');
  }

  private async advanceTurn(
    gameId: string,
    reason: TurnEndReason,
  ): Promise<EngineActionResult> {
    return this.withAdvanceLock(gameId, async () => {
      const startedAt = new Date();
      const endsAt = computeTurnEndsAt(startedAt, GAME_CONFIG.turnDurationMs);

      const step = await this.prisma.$transaction(async (tx) => {
        const game = await tx.game.findUniqueOrThrow({
          where: { id: gameId },
          include: { players: { orderBy: { seat: 'asc' } } },
        });
        if (game.status !== 'PLAYER_TURN' || !game.currentPlayerId) {
          return { kind: 'reject' as const, error: 'Няма активен ход' };
        }

        // Compare-and-swap: only the first closer of this turn wins the race.
        const closed = await tx.gameTurn.updateMany({
          where: { gameId, turnNumber: game.currentTurn, endedAt: null },
          data: { endedAt: startedAt, endReason: reason },
        });
        if (closed.count !== 1) {
          return { kind: 'reject' as const, error: 'Ходът вече е приключил' };
        }

        if (shouldDrawAfterTurn(game.currentTurn, game.maxTurns)) {
          return { kind: 'end' as const, gameId, playMode: game.playMode };
        }

        // ALTERNATING swaps asker; FIXED_ASKER keeps the same player asking
        // (until a correct guess hands the role to the opponent).
        const nextPlayer =
          game.playMode === 'FIXED_ASKER'
            ? game.players.find((p) => p.id === game.currentPlayerId)!
            : game.players.find((p) => p.id !== game.currentPlayerId)!;
        const nextTurn = game.currentTurn + 1;

        await tx.gameTurn.create({
          data: {
            gameId,
            playerId: nextPlayer.id,
            turnNumber: nextTurn,
            startedAt,
          },
        });
        const advanced = await tx.game.updateMany({
          where: { id: gameId, currentTurn: game.currentTurn, status: 'PLAYER_TURN' },
          data: {
            currentPlayerId: nextPlayer.id,
            currentTurn: nextTurn,
            turnStartedAt: startedAt,
            turnEndsAt: endsAt,
            status: 'PLAYER_TURN',
          },
        });
        if (advanced.count !== 1) {
          return { kind: 'reject' as const, error: 'Ходът вече е приключил' };
        }

        return { kind: 'continued' as const };
      });

      if (step.kind === 'reject') return { ok: false, error: step.error };

      if (step.kind === 'end') {
        if (step.playMode === 'FIXED_ASKER') {
          const words = await this.prisma.gamePersona.findMany({ where: { gameId } });
          const scored = words.filter((w) => w.solvedAtTurn != null);
          if (scored.length === 1) {
            await this.finishGame(gameId, scored[0]!.playerId, 'GAME_ENDED');
            return { ok: true, finished: true, views: await this.viewsForGame(gameId) };
          }
        }
        await this.finishDraw(gameId);
        return { ok: true, finished: true, views: await this.viewsForGame(gameId) };
      }

      this.armTimer(gameId, endsAt);
      return { ok: true, views: await this.viewsForGame(gameId) };
    });
  }

  private async finishGame(
    gameId: string,
    winnerPlayerId: string,
    reason: TurnEndReason,
  ) {
    this.clearTimer(gameId);
    const now = new Date();
    const game = await this.prisma.game.findUniqueOrThrow({
      where: { id: gameId },
      include: { players: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.gameTurn.updateMany({
        where: { gameId, turnNumber: game.currentTurn, endedAt: null },
        data: { endedAt: now, endReason: reason },
      });
      await tx.game.update({
        where: { id: gameId },
        data: {
          status: 'FINISHED',
          winnerId: winnerPlayerId,
          endedAt: now,
        },
      });
      await tx.gameRoom.update({
        where: { id: game.roomId },
        data: { status: 'CLOSED' },
      });
    });

    await this.updateStatistics(gameId, winnerPlayerId);
  }

  private async finishDraw(gameId: string) {
    this.clearTimer(gameId);
    const now = new Date();
    const game = await this.prisma.game.findUniqueOrThrow({ where: { id: gameId } });
    await this.prisma.$transaction(async (tx) => {
      await tx.game.update({
        where: { id: gameId },
        data: { status: 'DRAW', endedAt: now, winnerId: null },
      });
      await tx.gameRoom.update({
        where: { id: game.roomId },
        data: { status: 'CLOSED' },
      });
    });
    await this.updateStatistics(gameId, null);
  }

  private async updateStatistics(gameId: string, winnerPlayerId: string | null) {
    const game = await this.prisma.game.findUniqueOrThrow({
      where: { id: gameId },
      include: { players: true },
    });

    for (const player of game.players) {
      if (!player.userId) continue;
      const isWinner = winnerPlayerId === player.id;
      const isDraw = winnerPlayerId === null;
      await this.prisma.userStatistics.upsert({
        where: { userId: player.userId },
        create: {
          userId: player.userId,
          gamesPlayed: 1,
          wins: isWinner ? 1 : 0,
          losses: !isDraw && !isWinner ? 1 : 0,
          draws: isDraw ? 1 : 0,
          totalTurnsToWin: isWinner ? game.currentTurn : 0,
        },
        update: {
          gamesPlayed: { increment: 1 },
          wins: isWinner ? { increment: 1 } : undefined,
          losses: !isDraw && !isWinner ? { increment: 1 } : undefined,
          draws: isDraw ? { increment: 1 } : undefined,
          totalTurnsToWin: isWinner ? { increment: game.currentTurn } : undefined,
        },
      });
    }
  }

  remainingTime(turnEndsAt: Date | string | null | undefined): number {
    if (!turnEndsAt) return 0;
    return Math.ceil(remainingTurnMs(new Date(turnEndsAt)) / 1000);
  }
}
