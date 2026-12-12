import { jwtVerify } from 'jose';
import { config } from '../config.js';

/**
 * Accepts:
 * - short-lived socket tickets (`purpose: 'socket'`) from /api/auth/socket-token
 * - long-lived session JWTs from the personalities_session cookie (same-origin / credentials)
 */
export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const secret = new TextEncoder().encode(config.sessionSecret);
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string') return null;
    if (payload.purpose !== undefined && payload.purpose !== 'socket') return null;
    return payload.sub;
  } catch {
    return null;
  }
}
