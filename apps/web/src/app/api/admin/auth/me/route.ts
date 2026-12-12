import { connection } from 'next/server';
import { ApiError, handle, ok } from '@/lib/api';
import { getAdminSession } from '@/lib/admin-session';

export const GET = handle(async () => {
  await connection();
  const session = await getAdminSession();
  if (!session) throw new ApiError('Необходим е админ вход', 401);
  return ok({ ok: true, username: session.username });
});
