/**
 * Deterministic normalization for guess comparison.
 * Unicode NFKC → lowercase → strip punctuation/symbols → collapse whitespace.
 */
export function normalizeGuess(input: string): string {
  return input
    .normalize('NFKC')
    .toLocaleLowerCase('bg')
    .replace(/[\p{P}\p{S}]+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
