import { guestSchema } from '@/lib/validation';
import { handle, ok, parseBody } from '@/lib/api';
import { isUniqueViolation, toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createGuestResumeToken, createSession } from '@/lib/session';

function randomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += Math.floor(Math.random() * 10);
  return out;
}

export const POST = handle(async (request: Request) => {
  const { nickname } = await parseBody(request, guestSchema);
  const base = nickname ?? 'Гост';

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const username = attempt === 0 && nickname ? base : `${base}${randomDigits(4)}`;
    try {
      const user = await prisma.user.create({
        data: { username, isGuest: true, statistics: { create: {} } },
      });
      await createSession(user.id);
      return ok(
        {
          user: toPublicUser(user),
          resumeToken: createGuestResumeToken(user.id),
        },
        201,
      );
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('Could not allocate guest username');
});
