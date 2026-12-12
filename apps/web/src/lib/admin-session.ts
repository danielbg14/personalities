import { timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { ApiError } from './api';

export const ADMIN_COOKIE_NAME = 'personalities_admin_session';

const MAX_AGE_SECONDS = 60 * 60 * 12; // 12h

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET is not set');
    }
    return new TextEncoder().encode('dev-only-auth-secret-change-me');
  }
  return new TextEncoder().encode(secret);
}

function secureCookie(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://')
  );
}

function safeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function getAdminCredentials(): { username: string; password: string } | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;
  return { username, password };
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const creds = getAdminCredentials();
  if (!creds) return false;
  return safeEqualString(username, creds.username) && safeEqualString(password, creds.password);
}

export async function createAdminSession(username: string): Promise<void> {
  const token = await new SignJWT({ purpose: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: secureCookie(),
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] });
    if (payload.purpose !== 'admin' || !payload.sub) return null;
    return { username: payload.sub };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<{ username: string }> {
  const session = await getAdminSession();
  if (!session) throw new ApiError('Необходим е админ вход', 401);
  return session;
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: secureCookie(),
    maxAge: 0,
  });
}
