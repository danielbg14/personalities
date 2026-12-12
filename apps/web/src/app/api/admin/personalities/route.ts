import { connection } from 'next/server';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { requireAdmin } from '@/lib/admin-session';
import { isUniqueViolation } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { personalityCreateSchema } from '@/lib/validation';

function serialize(p: {
  id: string;
  name: string;
  imageUrl: string | null;
  imageFocusX: number;
  imageFocusY: number;
  imageZoom: number;
  locale: string;
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
}) {
  return {
    id: p.id,
    name: p.name,
    imageUrl: p.imageUrl,
    imageFocusX: p.imageFocusX,
    imageFocusY: p.imageFocusY,
    imageZoom: p.imageZoom,
    locale: p.locale,
    categoryId: p.categoryId,
    categoryName: p.category?.name ?? null,
    categorySlug: p.category?.slug ?? null,
  };
}

export const GET = handle(async () => {
  await connection();
  await requireAdmin();

  const rows = await prisma.personality.findMany({
    orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });

  return ok({
    personalities: rows.map(serialize),
    categories,
  });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin();
  const body = await parseBody(request, personalityCreateSchema);

  try {
    const created = await prisma.personality.create({
      data: {
        name: body.name,
        imageUrl: body.imageUrl || null,
        categoryId: body.categoryId ?? null,
        imageFocusX: body.imageFocusX,
        imageFocusY: body.imageFocusY,
        imageZoom: body.imageZoom,
        locale: body.locale,
      },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
    return ok({ personality: serialize(created) }, 201);
  } catch (e) {
    if (isUniqueViolation(e)) throw new ApiError('Личност с това име вече съществува', 409);
    throw e;
  }
});
