import bcrypt from 'bcryptjs';
import { accountSchema } from '@/lib/validation';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { isUniqueViolation, toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/session';

export const POST = handle(async (request: Request) => {
  const { username, email, password } = await parseBody(request, accountSchema);
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: { username, email, passwordHash, isGuest: false, statistics: { create: {} } },
    });
    await createSession(user.id);
    return ok({ user: toPublicUser(user) }, 201);
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new ApiError('Потребителското име или имейлът вече са заети', 409);
    }
    throw e;
  }
});
