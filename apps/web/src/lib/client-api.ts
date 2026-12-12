import type { PublicUserDto } from './dto';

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

export async function fetchMe(): Promise<PublicUserDto | null> {
  const { user } = await apiFetch<{ user: PublicUserDto | null }>('/api/auth/me');
  return user;
}

/** Returns the current user, silently creating a guest identity when nobody is signed in. */
export async function ensureUser(nickname?: string): Promise<PublicUserDto> {
  const existing = await fetchMe();
  if (existing) return existing;
  const clean = nickname?.trim();
  const { user } = await postJson<{ user: PublicUserDto }>('/api/auth/guest', clean ? { nickname: clean } : {});
  return user;
}
