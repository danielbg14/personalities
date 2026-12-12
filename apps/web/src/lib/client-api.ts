import type { PublicUserDto } from './dto';
import { clearActiveMatch, clearGuestResume, loadActiveMatch, loadGuestResume, saveGuestResume } from './guest-resume';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

/** Typed JSON fetch for the app's own /api routes. Throws ApiRequestError with the Bulgarian server message. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      cache: 'no-store',
      credentials: 'include',
      ...init,
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    });
  } catch {
    throw new ApiRequestError('Няма връзка със сървъра. Опитайте отново.', 0);
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
        ? data.error
        : 'Възникна грешка. Опитайте отново.';
    throw new ApiRequestError(message, res.status);
  }
  return data as T;
}

export function postJson<T>(url: string, body?: unknown): Promise<T> {
  return apiFetch<T>(url, { method: 'POST', body: JSON.stringify(body ?? {}) });
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Възникна грешка. Опитайте отново.';
}

function rememberResume(user: PublicUserDto, resumeToken?: string): void {
  if (user.isGuest && resumeToken) saveGuestResume(user.id, resumeToken);
}

export async function fetchMe(opts?: { remember?: boolean }): Promise<PublicUserDto | null> {
  const data = await apiFetch<{ user: PublicUserDto | null; resumeToken?: string }>('/api/auth/me');
  if (opts?.remember !== false && data.user) rememberResume(data.user, data.resumeToken);
  return data.user;
}

async function resumeWith(resume: { userId: string; token: string }): Promise<PublicUserDto | null> {
  try {
    const data = await postJson<{ user: PublicUserDto; resumeToken?: string }>('/api/auth/resume', resume);
    rememberResume(data.user, data.resumeToken ?? resume.token);
    return data.user;
  } catch {
    return null;
  }
}

async function resumeFromStorage(): Promise<PublicUserDto | null> {
  const resume = loadGuestResume();
  if (!resume) return null;
  const restored = await resumeWith(resume);
  if (!restored) clearGuestResume();
  return restored;
}

/**
 * Restores the guest that owns the active match when the cookie was replaced
 * by a fresh guest (common after tab close + landing again).
 */
export async function tryResumeUser(): Promise<PublicUserDto | null> {
  // Snapshot before /me — fetchMe would otherwise overwrite storage with the wrong guest.
  const saved = loadGuestResume();
  const me = await apiFetch<{ user: PublicUserDto | null; resumeToken?: string }>('/api/auth/me');
  const existing = me.user;

  if (saved && existing?.isGuest && existing.id !== saved.userId && loadActiveMatch()) {
    const restored = await resumeWith(saved);
    if (restored) return restored;
  }

  if (existing) {
    rememberResume(existing, me.resumeToken);
    return existing;
  }
  return resumeFromStorage();
}

/** Returns the current user, silently creating a guest identity when nobody is signed in. */
export async function ensureUser(nickname?: string): Promise<PublicUserDto> {
  const resumed = await tryResumeUser();
  if (resumed) return resumed;

  const clean = nickname?.trim();
  const data = await postJson<{ user: PublicUserDto; resumeToken?: string }>(
    '/api/auth/guest',
    clean ? { nickname: clean } : {},
  );
  rememberResume(data.user, data.resumeToken);
  return data.user;
}

/** Clears client-side guest resume + active match hints (call after logout). */
export function clearClientAuthState(): void {
  clearGuestResume();
  clearActiveMatch();
}
