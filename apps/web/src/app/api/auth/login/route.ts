import bcrypt from 'bcryptjs';
import { loginSchema } from '@/lib/validation';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/session';

export const POST = handle(async (request: Request) => {
  const { emailOrUsername, password } = await parseBody(request, loginSchema);

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername }],
      isGuest: false,
    },
  });

  const valid = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) throw new ApiError('Грешен имейл/потребителско име или парола', 401);

  await createSession(user.id);
  return ok({ user: toPublicUser(user) });
});
