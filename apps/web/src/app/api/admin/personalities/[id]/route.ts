import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { requireAdmin } from '@/lib/admin-session';
import { isUniqueViolation } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { personalityUpdateSchema } from '@/lib/validation';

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

export const PATCH = handle(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await parseBody(request, personalityUpdateSchema);

  const existing = await prisma.personality.findUnique({ where: { id } });
  if (!existing) throw new ApiError('Личността не е намерена', 404);

  try {
    const updated = await prisma.personality.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl || null } : {}),
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.imageFocusX !== undefined ? { imageFocusX: body.imageFocusX } : {}),
        ...(body.imageFocusY !== undefined ? { imageFocusY: body.imageFocusY } : {}),
        ...(body.imageZoom !== undefined ? { imageZoom: body.imageZoom } : {}),
        ...(body.locale !== undefined ? { locale: body.locale } : {}),
      },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
    return ok({ personality: serialize(updated) });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ApiError('Личност с това име вече съществува', 409);
    throw e;
  }
});

export const DELETE = handle(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;

  const existing = await prisma.personality.findUnique({ where: { id } });
  if (!existing) throw new ApiError('Личността не е намерена', 404);

  await prisma.personality.delete({ where: { id } });
  return ok({ ok: true });
});
