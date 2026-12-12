import { GAME_CONFIG } from '@personalities/shared';

export function computeTurnEndsAt(startedAt: Date, durationMs = GAME_CONFIG.turnDurationMs): Date {
  return new Date(startedAt.getTime() + durationMs);
}

export function isTurnExpired(turnEndsAt: Date, now = new Date()): boolean {
  return now.getTime() >= turnEndsAt.getTime();
}

export function remainingTurnMs(turnEndsAt: Date, now = new Date()): number {
  return Math.max(0, turnEndsAt.getTime() - now.getTime());
}

export function shouldDrawAfterTurn(currentTurn: number, maxTurns: number = GAME_CONFIG.maxTurns): boolean {
  return currentTurn >= maxTurns;
}

export function nextTurnNumber(currentTurn: number): number {
  return currentTurn + 1;
}
