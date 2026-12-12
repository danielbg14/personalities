import { connection } from 'next/server';
import { ApiError, handle, ok } from '@/lib/api';
import { createSocketAccessToken } from '@/lib/session';

export async function GET() {
  await connection();
  return handle(async () => {
    const token = await createSocketAccessToken();
    if (!token) throw new ApiError('Не си влязъл', 401);
    return ok({ token });
  })();
}
