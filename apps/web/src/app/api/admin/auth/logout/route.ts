import { handle, ok } from '@/lib/api';
import { clearAdminSession } from '@/lib/admin-session';

export const POST = handle(async () => {
  await clearAdminSession();
  return ok({ ok: true });
});
