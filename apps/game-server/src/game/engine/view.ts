import type {
  Game,
  GameMessage,
  GamePlayer,
  GameRoom,
  GameTurn,
  GamePersona,
  PrismaClient,
} from '@personalities/database';
import { decryptWord } from '@personalities/game-logic';
import type { PlayMode, TurnPhase } from '@personalities/shared';
import { config } from '../../config.js';
import type { PlayerView, PublicMessage, PublicPlayer } from './types.js';

type MessageWithTurn = GameMessage & { turn?: Pick<GameTurn, 'turnNumber'> | null };

type GameBundle = Game & {
  room: GameRoom;
  players: GamePlayer[];
  personas: GamePersona[];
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

  if (!question) return amAsker ? 'ask' : 'wait';
  if (!hasAnswer) return amAsker ? 'wait' : 'answer';
  return amAsker ? 'wait' : 'ask';
}

export function buildPlayerView(game: GameBundle, viewerPlayerId: string): PlayerView {
  const finished = game.status === 'FINISHED' || game.status === 'DRAW';
  const opponent = game.players.find((p) => p.id !== viewerPlayerId);
  const myPersona = game.personas.find((p) => p.playerId === viewerPlayerId);
  const opponentRow = opponent
    ? game.personas.find((p) => p.playerId === opponent.id)
    : undefined;

  let opponentPersonaName: string | null = null;
  let opponentPersonaImageUrl: string | null = null;
  let opponentPersonaFocusX: number | null = null;
  let opponentPersonaFocusY: number | null = null;
  let opponentPersonaZoom: number | null = null;
  let ownPersonaName: string | null = null;
  let ownPersonaImageUrl: string | null = null;
  let ownPersonaFocusX: number | null = null;
  let ownPersonaFocusY: number | null = null;
  let ownPersonaZoom: number | null = null;
  let ownPersonaNameLength: number | null = null;

  const started =
    game.status === 'PLAYER_TURN' ||
    game.status === 'IN_PROGRESS' ||
    game.status === 'FINISHED' ||
    game.status === 'DRAW';

  if (started && opponentRow) {
    opponentPersonaName = decryptWord(opponentRow.encryptedName, config.personaEncryptionKey);
    opponentPersonaImageUrl = opponentRow.imageUrl ?? null;
    opponentPersonaFocusX = opponentRow.imageFocusX ?? null;
    opponentPersonaFocusY = opponentRow.imageFocusY ?? null;
    opponentPersonaZoom = opponentRow.imageZoom ?? null;
  }
  if (myPersona && started) {
    const secret = decryptWord(myPersona.encryptedName, config.personaEncryptionKey);
    ownPersonaNameLength = secret.length;
    if (finished) {
      ownPersonaName = secret;
      ownPersonaImageUrl = myPersona.imageUrl ?? null;
      ownPersonaFocusX = myPersona.imageFocusX ?? null;
      ownPersonaFocusY = myPersona.imageFocusY ?? null;
      ownPersonaZoom = myPersona.imageZoom ?? null;
    }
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
    opponentPersonaName,
    opponentPersonaImageUrl,
    opponentPersonaFocusX,
    opponentPersonaFocusY,
    opponentPersonaZoom,
    ownPersonaName,
    ownPersonaImageUrl,
    ownPersonaFocusX,
    ownPersonaFocusY,
    ownPersonaZoom,
    ownPersonaNameLength,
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
      personas: true,
      messages: {
        orderBy: { createdAt: 'asc' },
        include: { turn: { select: { turnNumber: true } } },
      },
    },
  });
}
