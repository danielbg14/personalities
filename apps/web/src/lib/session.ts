import { createHmac, timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'personalities_session';

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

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

/** Deterministic guest resume token (survives tab close via localStorage). */
export function createGuestResumeToken(userId: string): string {
  return createHmac('sha256', getSecret()).update(`guest-resume:${userId}`).digest('base64url');
}

export function verifyGuestResumeToken(userId: string, token: string): boolean {
  try {
    const expected = Buffer.from(createGuestResumeToken(userId));
    const got = Buffer.from(token);
    return expected.length === got.length && timingSafeEqual(expected, got);
  } catch {
    return false;
  }
}

function secureCookie(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://')
  );
}

export async function createSession(userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: secureCookie(),
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getSession(): Promise<{ userId: string } | null> {
  const token = await getSessionToken();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] });
    return payload.sub ? { userId: payload.sub } : null;
  } catch {
    return null;
  }
}

/** Short-lived JWT for Socket.IO handshake — never expose the httpOnly session cookie value. */
export async function createSocketAccessToken(): Promise<string | null> {
  const session = await getSession();
  if (!session) return null;
  return new SignJWT({ purpose: 'socket' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime('2m')
    .sign(getSecret());
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: secureCookie(),
    maxAge: 0,
  });
}
