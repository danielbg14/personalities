import type { PrismaClient, PersonaSource } from '@personalities/database';
import { encryptWord, normalizeGuess } from '@personalities/game-logic';
import { config } from '../../config.js';

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

type Assigned = {
  name: string;
  personalityId?: string;
  imageUrl?: string | null;
  imageFocusX?: number | null;
  imageFocusY?: number | null;
  imageZoom?: number | null;
};

export async function assignPersonas(prisma: PrismaClient, gameId: string): Promise<void> {
  const game = await prisma.game.findUniqueOrThrow({
    where: { id: gameId },
    include: { players: { orderBy: { seat: 'asc' } } },
  });

  if (game.players.length !== 2) {
    throw new Error('Need exactly 2 players to assign personas');
  }

  const [p0, p1] = game.players;
  const source = game.personaMode as PersonaSource;

  let forP0: Assigned;
  let forP1: Assigned;

  if (source === 'CUSTOM') {
    const n0 = p1.customPersonaForOpponent?.trim();
    const n1 = p0.customPersonaForOpponent?.trim();
    if (!n0 || !n1) throw new Error('Custom personas missing');
    if (normalizeGuess(n0) === normalizeGuess(n1)) {
      throw new Error('Custom personas must differ');
    }
    forP0 = { name: n0, imageUrl: p1.customPersonaImageUrl, imageFocusX: 50, imageFocusY: 18, imageZoom: 1 };
    forP1 = { name: n1, imageUrl: p0.customPersonaImageUrl, imageFocusX: 50, imageFocusY: 18, imageZoom: 1 };
  } else {
    const where =
      source === 'CATEGORY' && game.categoryId
        ? { categoryId: game.categoryId, locale: 'bg' }
        : { locale: 'bg' };
    const pool = await prisma.personality.findMany({ where });
    if (pool.length < 2) throw new Error('Not enough personalities in pool');

    const first = pickRandom(pool);
    const remaining = pool.filter((p) => p.id !== first.id);
    const second = pickRandom(remaining.length ? remaining : pool);
    forP0 = {
      name: first.name,
      personalityId: first.id,
      imageUrl: first.imageUrl,
      imageFocusX: first.imageFocusX,
      imageFocusY: first.imageFocusY,
      imageZoom: first.imageZoom,
    };
    forP1 = {
      name: second.name,
      personalityId: second.id,
      imageUrl: second.imageUrl,
      imageFocusX: second.imageFocusX,
      imageFocusY: second.imageFocusY,
      imageZoom: second.imageZoom,
    };
  }

  await prisma.gamePersona.deleteMany({ where: { gameId } });
  await prisma.gamePersona.createMany({
    data: [
      {
        gameId,
        playerId: p0.id,
        personalityId: forP0.personalityId,
        encryptedName: encryptWord(forP0.name, config.personaEncryptionKey),
        imageUrl: forP0.imageUrl ?? null,
        imageFocusX: forP0.imageFocusX ?? 50,
        imageFocusY: forP0.imageFocusY ?? 18,
        imageZoom: forP0.imageZoom ?? 1,
        source,
      },
      {
        gameId,
        playerId: p1.id,
        personalityId: forP1.personalityId,
        encryptedName: encryptWord(forP1.name, config.personaEncryptionKey),
        imageUrl: forP1.imageUrl ?? null,
        imageFocusX: forP1.imageFocusX ?? 50,
        imageFocusY: forP1.imageFocusY ?? 18,
        imageZoom: forP1.imageZoom ?? 1,
        source,
      },
    ],
  });
}
