import { decryptWord } from '@personalities/game-logic';
import { ApiError } from './api';

export function getWordKey(): string {
  const key = process.env.PERSONA_ENCRYPTION_KEY;
  if (!key) {
    if (process.env.NODE_ENV === 'production') throw new ApiError('Липсва конфигурация за думите', 500);
    return 'dev-only-change-me-32chars-min!!';
  }
  return key;
}

/** Decrypts a stored word; returns null instead of throwing on a corrupt payload. */
export function safeDecrypt(payload: string | null | undefined): string | null {
  if (!payload) return null;
  try {
    return decryptWord(payload, getWordKey());
  } catch {
    return null;
  }
}

export const STARTED_STATUSES = ['IN_PROGRESS', 'PLAYER_TURN', 'FINISHED', 'DRAW'] as const;
export const FINISHED_STATUSES = ['FINISHED', 'DRAW'] as const;

/** Players are referenced by GamePlayer.id in most places; tolerate User.id as well. */
export function matchesPlayer(ref: string | null | undefined, player: { id: string; userId: string | null }): boolean {
  if (!ref) return false;
  return ref === player.id || (player.userId !== null && ref === player.userId);
}
