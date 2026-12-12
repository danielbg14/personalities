import { connection } from 'next/server';
import { handle, ok } from '@/lib/api';
import { getCurrentUser, toPublicUser } from '@/lib/auth';

export const GET = handle(async () => {
  await connection();
  const user = await getCurrentUser();
  return ok({ user: user ? toPublicUser(user) : null });
});
