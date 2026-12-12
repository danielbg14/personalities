import { normalizeGuess } from './normalize.js';

export function isCorrectGuess(secretWord: string, guess: string): boolean {
  return normalizeGuess(secretWord) === normalizeGuess(guess);
}
