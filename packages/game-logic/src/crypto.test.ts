import { describe, expect, it } from 'vitest';
import { decryptWord, encryptWord } from './crypto.js';

describe('word crypto', () => {
  it('round-trips Bulgarian words', () => {
    const secret = 'dev-only-change-me-32chars-min!!';
    const encrypted = encryptWord('жираф', secret);
    expect(encrypted).not.toContain('жираф');
    expect(decryptWord(encrypted, secret)).toBe('жираф');
  });
});
