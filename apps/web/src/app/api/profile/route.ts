import { z } from 'zod';
import { ApiError, handle, ok, parseBody } from '@/lib/api';
import { isUniqueViolation, requireUser, toPublicUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { usernameSchema } from '@/lib/validation';

const profileUpdateSchema = z
  .object({
    username: usernameSchema.optional(),
    avatarUrl: z
      .string()
      .trim()
      .max(500, 'Адресът на аватара е твърде дълъг')
      .url('Невалиден адрес на аватар')
      .nullish()
      .or(z.literal('')),
  })
  .refine((v) => v.username !== undefined || v.avatarUrl !== undefined, {
    message: 'Няма данни за обновяване',
  });

export const GET = handle(async () => {
  const user = await requireUser();
  const statistics = await prisma.userStatistics.findUnique({ where: { userId: user.id } });
  return ok({
    user: toPublicUser(user),
    statistics: statistics && {
      wins: statistics.wins,
      losses: statistics.losses,
      draws: statistics.draws,
      gamesPlayed: statistics.gamesPlayed,
      totalTurnsToWin: statistics.totalTurnsToWin,
    },
  });
});

export const PATCH = handle(async (request: Request) => {
  const current = await requireUser();
  const body = await parseBody(request, profileUpdateSchema);

  try {
    const user = await prisma.user.update({
      where: { id: current.id },
      data: {
        ...(body.username !== undefined ? { username: body.username } : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl || null } : {}),
      },
    });
    if (body.username !== undefined) {
      await prisma.gamePlayer.updateMany({ where: { userId: user.id }, data: { nickname: user.username } });
    }
    return ok({ user: toPublicUser(user) });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ApiError('Потребителското име вече е заето', 409);
    throw e;
  }
});
