import type { User } from '@personalities/database';
import { ApiError } from './api';
import { prisma } from './prisma';
import { getSession } from './session';

export type PublicUser = Pick<User, 'id' | 'username' | 'email' | 'avatarUrl' | 'isGuest'>;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    isGuest: user.isGuest,
  };
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError('Необходимо е да влезете в профила си', 401);
  return user;
}

export function isUniqueViolation(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002';
}
