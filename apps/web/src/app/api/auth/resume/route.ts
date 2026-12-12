import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createGuestResumeToken, createSession, verifyGuestResumeToken } from '@/lib/session';
import { resumeGuestSchema } from '@/lib/validation';

export const POST = handle(async (request: Request) => {
  const { userId, token } = await parseBody(request, resumeGuestSchema);

  if (!verifyGuestResumeToken(userId, token)) {
    throw new ApiError('Невалиден ключ за продължаване', 401);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isGuest) {
    throw new ApiError('Гостът не е намерен', 404);
  }

  await createSession(user.id);
  return ok({
    user: toPublicUser(user),
    resumeToken: createGuestResumeToken(user.id),
  });
});
