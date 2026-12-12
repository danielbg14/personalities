import { describe, expect, it } from 'vitest';
import { isCorrectGuess } from './guess.js';
import { normalizeGuess } from './normalize.js';

describe('normalizeGuess', () => {
  it('normalizes case and punctuation', () => {
    expect(normalizeGuess('ЖИРАФ!')).toBe(normalizeGuess('жираф'));
  });

  it('collapses whitespace', () => {
    expect(normalizeGuess('  жи раф  ')).toBe('жи раф');
  });
});

describe('isCorrectGuess', () => {
  it('accepts case-insensitive exact matches', () => {
    expect(isCorrectGuess('Жираф', 'жираф')).toBe(true);
    expect(isCorrectGuess('Жираф', 'ЖИРАФ!')).toBe(true);
  });

  it('rejects plural / different words', () => {
    expect(isCorrectGuess('Жираф', 'Жирафи')).toBe(false);
  });
});
