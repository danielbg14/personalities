import { generateRoomCode } from '@personalities/game-logic';
import { GAME_CONFIG } from '@personalities/shared';
import { handle, ok, parseBody } from '@/lib/api';
import { isUniqueViolation, requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { resolveWordSettings, roomInclude, serializeRoom } from '@/lib/rooms';
import { roomSettingsSchema } from '@/lib/validation';

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const body = await parseBody(request, roomSettingsSchema);
  const { personaMode, categoryId } = await resolveWordSettings(body.personaMode, body.categoryId);
  const playMode = body.playMode;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      const room = await prisma.gameRoom.create({
        data: {
          code: generateRoomCode(),
          hostId: user.id,
          personaMode,
          playMode,
          categoryId,
          games: {
            create: {
              personaMode,
              playMode,
              categoryId,
              maxTurns: GAME_CONFIG.maxTurns,
              players: {
                create: { userId: user.id, seat: 0, nickname: user.username, isHost: true },
              },
            },
          },
        },
        include: roomInclude,
      });
      return ok({ room: serializeRoom(room, user.id) }, 201);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('Could not allocate room code');
});
