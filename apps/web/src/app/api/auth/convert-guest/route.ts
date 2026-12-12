import bcrypt from 'bcryptjs';
import { accountSchema } from '@/lib/validation';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { isUniqueViolation, requireUser, toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const POST = handle(async (request: Request) => {
  const current = await requireUser();
  if (!current.isGuest) throw new ApiError('Профилът вече е регистриран', 409);

  const { username, email, password } = await parseBody(request, accountSchema);
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.update({
      where: { id: current.id },
      data: { username, email, passwordHash, isGuest: false },
    });
    await prisma.gamePlayer.updateMany({ where: { userId: user.id }, data: { nickname: user.username } });
    return ok({ user: toPublicUser(user) });
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new ApiError('Потребителското име или имейлът вече са заети', 409);
    }
    throw e;
  }
});
