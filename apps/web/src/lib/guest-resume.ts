const RESUME_KEY = 'personalities_guest_resume';
const MATCH_KEY = 'personalities_active_match';

export interface GuestResume {
  userId: string;
  token: string;
}

export interface ActiveMatch {
  roomCode: string;
  gameId: string;
}

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode / quota — ignore
  }
}

function removeKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function saveGuestResume(userId: string, token: string): void {
  writeJson(RESUME_KEY, { userId, token } satisfies GuestResume);
}

export function loadGuestResume(): GuestResume | null {
  const data = readJson<GuestResume>(RESUME_KEY);
  if (!data || typeof data.userId !== 'string' || typeof data.token !== 'string') return null;
  if (!data.userId || !data.token) return null;
  return data;
}

export function clearGuestResume(): void {
  removeKey(RESUME_KEY);
}

export function saveActiveMatch(match: ActiveMatch): void {
  if (!match.roomCode || !match.gameId) return;
  writeJson(MATCH_KEY, match);
}

export function loadActiveMatch(): ActiveMatch | null {
  const data = readJson<ActiveMatch>(MATCH_KEY);
  if (!data || typeof data.roomCode !== 'string' || typeof data.gameId !== 'string') return null;
  if (!data.roomCode || !data.gameId) return null;
  return data;
}

export function clearActiveMatch(): void {
  removeKey(MATCH_KEY);
}
