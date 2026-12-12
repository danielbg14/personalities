import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@personalities/database';
import { decryptWord } from '@personalities/game-logic';
import { GameEngine } from './GameEngine.js';

const SECRET = process.env.PERSONA_ENCRYPTION_KEY ?? 'dev-only-change-me-32chars-min!!';

async function seedMatch(playMode: 'ALTERNATING' | 'FIXED_ASKER' = 'ALTERNATING') {
  const u1 = await prisma.user.create({
    data: {
      username: `p1_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      isGuest: true,
      statistics: { create: {} },
    },
  });
  const u2 = await prisma.user.create({
    data: {
      username: `p2_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      isGuest: true,
      statistics: { create: {} },
    },
  });
  const room = await prisma.gameRoom.create({
    data: {
      code: `T${Date.now().toString().slice(-5)}${Math.random().toString(36).slice(2, 3)}`.slice(0, 6).toUpperCase(),
      hostId: u1.id,
      status: 'FULL',
      playMode,
    },
  });
  const game = await prisma.game.create({
    data: {
      roomId: room.id,
      status: 'READY',
      personaMode: 'CUSTOM',
      playMode,
      players: {
        create: [
          {
            userId: u1.id,
            seat: 0,
            nickname: u1.username,
            isHost: true,
            isReady: true,
            customPersonaForOpponent: 'Айнщайн',
          },
          {
            userId: u2.id,
            seat: 1,
            nickname: u2.username,
            isHost: false,
            isReady: true,
            customPersonaForOpponent: 'Кюри',
          },
        ],
      },
    },
    include: { players: true },
  });
  return { u1, u2, game, room };
}

describe('GameEngine', () => {
  const engine = new GameEngine(prisma);

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('starts game, assigns encrypted personas, reveals only opponent persona', async () => {
    const { u1, u2, game } = await seedMatch();
    const start = await engine.startGame(game.id);
    expect(start.ok).toBe(true);

    const view1 = await engine.getStateForUser(game.id, u1.id);
    const view2 = await engine.getStateForUser(game.id, u2.id);
    // p0 wrote "Айнщайн" for opponent → that is p1's secret; p0 sees opponent persona "Айнщайн"
    // p1 wrote "Кюри" for opponent → that is p0's secret; p1 sees opponent persona "Кюри"
    expect(view1?.opponentPersonaName).toBe('Айнщайн');
    expect(view1?.ownPersonaName).toBeNull();
    expect(view1?.ownPersonaNameLength).toBe('Кюри'.length);
    expect(view2?.opponentPersonaName).toBe('Кюри');
    expect(view2?.ownPersonaName).toBeNull();
    expect(view2?.ownPersonaNameLength).toBe('Айнщайн'.length);

    const words = await prisma.gamePersona.findMany({ where: { gameId: game.id } });
    expect(words).toHaveLength(2);
    for (const w of words) {
      expect(w.encryptedName).not.toContain('Айнщайн');
      expect(decryptWord(w.encryptedName, SECRET).length).toBeGreaterThan(0);
    }
  });

  it('rejects question off-turn and accepts on-turn', async () => {
    const { u1, u2, game } = await seedMatch();
    await engine.startGame(game.id);
    const state = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = state!.currentPlayerId === state!.mePlayerId ? u1.id : u2.id;
    const waitingUserId = activeUserId === u1.id ? u2.id : u1.id;

    const denied = await engine.askQuestion(game.id, waitingUserId, 'Животно ли съм?');
    expect(denied.ok).toBe(false);

    const ok = await engine.askQuestion(game.id, activeUserId, 'Животно ли съм?');
    expect(ok.ok).toBe(true);

    const second = await engine.askQuestion(game.id, activeUserId, 'Още един?');
    expect(second.ok).toBe(false);
  });

  it('answer switches turn to the other player', async () => {
    const { u1, u2, game } = await seedMatch();
    await engine.startGame(game.id);
    const before = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = before!.currentPlayerId === before!.mePlayerId ? u1.id : u2.id;
    const waitingUserId = activeUserId === u1.id ? u2.id : u1.id;
    const activePlayerId = before!.currentPlayerId;

    await engine.askQuestion(game.id, activeUserId, 'Животно ли съм?');
    const answered = await engine.answer(game.id, waitingUserId, 'Да.');
    expect(answered.ok).toBe(true);

    const after = await engine.getStateForUser(game.id, u1.id);
    expect(after?.currentPlayerId).not.toBe(activePlayerId);
    expect(after?.currentTurn).toBe(2);
  });

  it('FIXED_ASKER keeps the same asker after answer', async () => {
    const { u1, u2, game } = await seedMatch('FIXED_ASKER');
    await engine.startGame(game.id);
    const before = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = before!.currentPlayerId === before!.mePlayerId ? u1.id : u2.id;
    const waitingUserId = activeUserId === u1.id ? u2.id : u1.id;
    const activePlayerId = before!.currentPlayerId;

    await engine.askQuestion(game.id, activeUserId, 'Животно ли съм?');
    const answered = await engine.answer(game.id, waitingUserId, 'Да.');
    expect(answered.ok).toBe(true);

    const after = await engine.getStateForUser(game.id, u1.id);
    expect(after?.currentPlayerId).toBe(activePlayerId);
    expect(after?.currentTurn).toBe(2);
    expect(after?.playMode).toBe('FIXED_ASKER');
  });

  it('FIXED_ASKER hands asking to opponent after a correct guess', async () => {
    const { u1, u2, game } = await seedMatch('FIXED_ASKER');
    await engine.startGame(game.id);
    const before = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = before!.currentPlayerId === before!.mePlayerId ? u1.id : u2.id;
    const waitingUserId = activeUserId === u1.id ? u2.id : u1.id;
    const activePlayerId = before!.currentPlayerId!;

    const players = await prisma.gamePlayer.findMany({ where: { gameId: game.id } });
    const active = players.find((p) => p.id === activePlayerId)!;
    const secret = active.seat === 0 ? 'Кюри' : 'Айнщайн';

    const result = await engine.guess(game.id, activeUserId, secret);
    expect(result.ok).toBe(true);
    expect(result.guessCorrect).toBe(true);
    expect(result.askerSwitched).toBe(true);
    expect(result.finished).toBeFalsy();

    const after = await engine.getStateForUser(game.id, waitingUserId);
    expect(after?.currentPlayerId).not.toBe(activePlayerId);
    expect(after?.status).toBe('PLAYER_TURN');
  });

  it('wrong guess continues; correct guess finishes', async () => {
    const { u1, u2, game } = await seedMatch();
    await engine.startGame(game.id);
    const state = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = state!.currentPlayerId === state!.mePlayerId ? u1.id : u2.id;
    const activeView = await engine.getStateForUser(game.id, activeUserId);
    // active player's secret is the custom word assigned TO them = opponent's customPersonaForOpponent
    // p0 secret = p1.custom = Айнщайн; p1 secret = p0.custom = Кюри
    const players = await prisma.gamePlayer.findMany({ where: { gameId: game.id } });
    const active = players.find((p) => p.id === activeView!.mePlayerId)!;
    const secret = active.seat === 0 ? 'Кюри' : 'Айнщайн';

    const wrong = await engine.guess(game.id, activeUserId, 'слон');
    expect(wrong.ok).toBe(true);
    expect(wrong.guessCorrect).toBe(false);
    expect(wrong.finished).toBeFalsy();

    const right = await engine.guess(game.id, activeUserId, secret.toUpperCase() + '!');
    expect(right.ok).toBe(true);
    expect(right.guessCorrect).toBe(true);
    expect(right.finished).toBe(true);

    const finished = await prisma.game.findUniqueOrThrow({ where: { id: game.id } });
    expect(finished.status).toBe('FINISHED');
    expect(finished.winnerId).toBe(active.id);

    const unlocked = await engine.getStateForUser(game.id, activeUserId);
    expect(unlocked?.historyUnlocked).toBe(true);
    expect(unlocked?.ownPersonaName).toBe(secret);
  });

  it('handles duplicate clientEventId once', async () => {
    const { u1, u2, game } = await seedMatch();
    await engine.startGame(game.id);
    const state = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = state!.currentPlayerId === state!.mePlayerId ? u1.id : u2.id;
    const eventId = `evt-${Date.now()}`;
    await engine.askQuestion(game.id, activeUserId, 'Първи?', eventId);
    await engine.askQuestion(game.id, activeUserId, 'Първи?', eventId);
    const count = await prisma.gameMessage.count({
      where: { gameId: game.id, type: 'QUESTION' },
    });
    expect(count).toBe(1);
  });

  it('end turn switches player', async () => {
    const { u1, u2, game } = await seedMatch();
    await engine.startGame(game.id);
    const before = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = before!.currentPlayerId === before!.mePlayerId ? u1.id : u2.id;
    const activePlayerId = before!.currentPlayerId;
    const result = await engine.endTurn(game.id, activeUserId);
    expect(result.ok).toBe(true);
    const after = await engine.getStateForUser(game.id, u1.id);
    expect(after?.currentPlayerId).not.toBe(activePlayerId);
    expect(after?.currentTurn).toBe(2);
  });

  it('reaches draw after maxTurns', async () => {
    const { u1, u2, game } = await seedMatch();
    await prisma.game.update({ where: { id: game.id }, data: { maxTurns: 1 } });
    await engine.startGame(game.id);
    const before = await engine.getStateForUser(game.id, u1.id);
    const activeUserId = before!.currentPlayerId === before!.mePlayerId ? u1.id : u2.id;
    const result = await engine.endTurn(game.id, activeUserId);
    expect(result.ok).toBe(true);
    expect(result.finished).toBe(true);
    const finished = await prisma.game.findUniqueOrThrow({ where: { id: game.id } });
    expect(finished.status).toBe('DRAW');
  });

  it('expireTurn advances when deadline passed', async () => {
    const { u1, game } = await seedMatch();
    await engine.startGame(game.id);
    await prisma.game.update({
      where: { id: game.id },
      data: { turnEndsAt: new Date(Date.now() - 1000) },
    });
    const before = await engine.getStateForUser(game.id, u1.id);
    const result = await engine.expireTurn(game.id);
    expect(result.ok).toBe(true);
    const after = await engine.getStateForUser(game.id, u1.id);
    expect(after?.currentTurn).toBe((before?.currentTurn ?? 0) + 1);
  });
});

