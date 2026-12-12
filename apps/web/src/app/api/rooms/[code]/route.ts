import { handle, ok } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { loadRoom, serializeRoom } from '@/lib/rooms';

export const GET = handle(
  async (_request: Request, { params }: { params: Promise<{ code: string }> }) => {
    const { code } = await params;
    const [room, user] = await Promise.all([loadRoom(code), getCurrentUser()]);
    return ok({ room: serializeRoom(room, user?.id) });
  },
);
