import type { PrismaClient, WordSource } from '@mindtag/database';
import { encryptWord, normalizeGuess } from '@mindtag/game-logic';
import { config } from '../../config.js';

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

export async function assignWords(prisma: PrismaClient, gameId: string): Promise<void> {
  const game = await prisma.game.findUniqueOrThrow({
    where: { id: gameId },
    include: { players: { orderBy: { seat: 'asc' } } },
  });

  if (game.players.length !== 2) {
    throw new Error('Need exactly 2 players to assign words');
  }

  const [p0, p1] = game.players;
  const source = game.wordMode as WordSource;

  let wordForP0: { text: string; wordId?: string };
  let wordForP1: { text: string; wordId?: string };

  if (source === 'CUSTOM') {
    const w0 = p1.customWordForOpponent?.trim();
    const w1 = p0.customWordForOpponent?.trim();
    if (!w0 || !w1) throw new Error('Custom words missing');
    if (normalizeGuess(w0) === normalizeGuess(w1)) {
      throw new Error('Custom words must differ');
    }
    wordForP0 = { text: w0 };
    wordForP1 = { text: w1 };
  } else {
    const where =
      source === 'CATEGORY' && game.categoryId
        ? { categoryId: game.categoryId, locale: 'bg' }
        : { locale: 'bg' };
    const pool = await prisma.word.findMany({ where });
    if (pool.length < 2) throw new Error('Not enough words in pool');

    const first = pickRandom(pool);
    const remaining = pool.filter((w) => w.id !== first.id);
    const second = pickRandom(remaining.length ? remaining : pool);
    // p0 gets first, p1 gets second — each sees the opponent's word
    wordForP0 = { text: first.text, wordId: first.id };
    wordForP1 = { text: second.text, wordId: second.id };
  }

  await prisma.gameWord.deleteMany({ where: { gameId } });
  await prisma.gameWord.createMany({
    data: [
      {
        gameId,
        playerId: p0.id,
        wordId: wordForP0.wordId,
        encryptedWord: encryptWord(wordForP0.text, config.wordEncryptionKey),
        source,
      },
      {
        gameId,
        playerId: p1.id,
        wordId: wordForP1.wordId,
        encryptedWord: encryptWord(wordForP1.text, config.wordEncryptionKey),
        source,
      },
    ],
  });
}
