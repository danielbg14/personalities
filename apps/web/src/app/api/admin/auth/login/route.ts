import { ApiError, handle, ok, parseBody } from '@/lib/api';
import {
  createAdminSession,
  getAdminCredentials,
  verifyAdminCredentials,
} from '@/lib/admin-session';
import { adminLoginSchema } from '@/lib/validation';

export const POST = handle(async (request: Request) => {
  if (!getAdminCredentials()) {
    throw new ApiError('Админ входът не е конфигуриран (ADMIN_USERNAME / ADMIN_PASSWORD)', 503);
  }

  const { username, password } = await parseBody(request, adminLoginSchema);
  if (!verifyAdminCredentials(username, password)) {
    throw new ApiError('Грешно потребителско име или парола', 401);
  }

  await createAdminSession(username);
  return ok({ ok: true, username });
});
