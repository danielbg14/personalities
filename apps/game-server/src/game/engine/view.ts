import type {
  Game,
  GameMessage,
  GamePlayer,
  GameRoom,
  GameTurn,
  GameWord,
  PrismaClient,
} from '@mindtag/database';
import { decryptWord } from '@mindtag/game-logic';
import type { PlayMode, TurnPhase } from '@mindtag/shared';
import { config } from '../../config.js';
import type { PlayerView, PublicMessage, PublicPlayer } from './types.js';

type MessageWithTurn = GameMessage & { turn?: Pick<GameTurn, 'turnNumber'> | null };

type GameBundle = Game & {
  room: GameRoom;
  players: GamePlayer[];
  words: GameWord[];
  messages: MessageWithTurn[];
};

function resolvePhase(game: GameBundle, viewerPlayerId: string): TurnPhase {
  if (game.status !== 'PLAYER_TURN' && game.status !== 'IN_PROGRESS') {
    return 'wait';
  }

  const amAsker = game.currentPlayerId === viewerPlayerId;
  const onThisTurn = game.messages.filter((m) => m.turn?.turnNumber === game.currentTurn);
  const question = onThisTurn.find((m) => m.type === 'QUESTION');
  const hasAnswer =
    !!question &&
    onThisTurn.some((m) => m.type === 'ANSWER' && m.createdAt >= question.createdAt);

  // No question yet → asker asks, opponent waits
  if (!question) return amAsker ? 'ask' : 'wait';
  // Question sent, waiting for reply → asker waits, opponent answers
  if (!hasAnswer) return amAsker ? 'wait' : 'answer';
  // Answer already in (brief race before turn advance)
  return amAsker ? 'wait' : 'ask';
}

export function buildPlayerView(game: GameBundle, viewerPlayerId: string): PlayerView {
  const finished = game.status === 'FINISHED' || game.status === 'DRAW';
  const opponent = game.players.find((p) => p.id !== viewerPlayerId);
  const myWord = game.words.find((w) => w.playerId === viewerPlayerId);
  const opponentWordRow = opponent
    ? game.words.find((w) => w.playerId === opponent.id)
    : undefined;

  let opponentWord: string | null = null;
  let ownWord: string | null = null;
  let ownWordLength: number | null = null;

  const started =
    game.status === 'PLAYER_TURN' ||
    game.status === 'IN_PROGRESS' ||
    game.status === 'FINISHED' ||
    game.status === 'DRAW';

  if (started && opponentWordRow) {
    opponentWord = decryptWord(opponentWordRow.encryptedWord, config.wordEncryptionKey);
  }
  if (myWord && started) {
    const secret = decryptWord(myWord.encryptedWord, config.wordEncryptionKey);
    ownWordLength = secret.length;
    if (finished) ownWord = secret;
  }

  const players: PublicPlayer[] = game.players.map((p) => ({
    id: p.id,
    userId: p.userId,
    seat: p.seat,
    nickname: p.nickname,
    isHost: p.isHost,
    isReady: p.isReady,
  }));

  const messages: PublicMessage[] = game.messages.map((m) => ({
    id: m.id,
    type: m.type,
    content: m.content,
    playerId: m.playerId,
    turnId: m.turnId,
    turnNumber: m.turn?.turnNumber,
    createdAt: m.createdAt.toISOString(),
  }));

  return {
    gameId: game.id,
    roomCode: game.room.code,
    status: game.status,
    playMode: game.playMode as PlayMode,
    currentTurn: game.currentTurn,
    maxTurns: game.maxTurns,
    currentPlayerId: game.currentPlayerId,
    turnStartedAt: game.turnStartedAt?.toISOString() ?? null,
    turnEndsAt: game.turnEndsAt?.toISOString() ?? null,
    winnerId: game.winnerId,
    mePlayerId: viewerPlayerId,
    opponentWord,
    ownWord,
    ownWordLength,
    phase: resolvePhase(game, viewerPlayerId),
    players,
    messages,
    historyUnlocked: finished,
  };
}

export async function loadGameBundle(prisma: PrismaClient, gameId: string): Promise<GameBundle | null> {
  return prisma.game.findUnique({
    where: { id: gameId },
    include: {
      room: true,
      players: { orderBy: { seat: 'asc' } },
      words: true,
      messages: {
        orderBy: { createdAt: 'asc' },
        include: { turn: { select: { turnNumber: true } } },
      },
    },
  });
}
