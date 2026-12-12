import { connection } from 'next/server';
import { handle, ok } from '@/lib/api';
import { getCurrentUser, toPublicUser } from '@/lib/auth';
import { createGuestResumeToken } from '@/lib/session';

export const GET = handle(async () => {
  await connection();
  const user = await getCurrentUser();
  if (!user) return ok({ user: null });
  return ok({
    user: toPublicUser(user),
    resumeToken: user.isGuest ? createGuestResumeToken(user.id) : undefined,
  });
});
