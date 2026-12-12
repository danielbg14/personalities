import { connection } from 'next/server';
import { handle, ok } from '@/lib/api';
import { prisma } from '@/lib/prisma';

export const GET = handle(async () => {
  await connection();
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { personalities: true } } },
  });
  return ok({
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      personaCount: c._count.personalities,
    })),
  });
});
