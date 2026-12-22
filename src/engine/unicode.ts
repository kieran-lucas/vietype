/**
 * Unicode normalization and grapheme-aware segmentation utilities.
 * Always normalizes text to Unicode NFC before comparison so composed
 * and decomposed Vietnamese characters (e.g., "tiếng" in NFC vs NFD)
 * are treated identically.
 */

let cachedSegmenter: Intl.Segmenter | null | undefined;

function getGraphemeSegmenter(): Intl.Segmenter | null {
  if (cachedSegmenter !== undefined) {
    return cachedSegmenter;
  }
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      cachedSegmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' });
      return cachedSegmenter;
    } catch {
      cachedSegmenter = null;
      return null;
    }
  }
  cachedSegmenter = null;
  return null;
}

/**
 * Normalize a string to Unicode NFC (Canonical Decomposition followed by
 * Canonical Composition).
 */
export function normalizeNFC(input: string): string {
  return input.normalize('NFC');
}

/**
 * Segment a string into user-perceived grapheme clusters.
 * Uses Intl.Segmenter when available; falls back to combining-mark-aware
 * Unicode regex matching so Vietnamese base letters + combining marks
 * remain grouped as single visual characters.
 */
export function segmentGraphemes(input: string, forceFallback = false): string[] {
  const normalized = normalizeNFC(input);
  if (normalized.length === 0) {
    return [];
  }

  if (!forceFallback) {
    const segmenter = getGraphemeSegmenter();
    if (segmenter) {
      const result: string[] = [];
      for (const { segment } of segmenter.segment(normalized)) {
        result.push(segment);
      }
      return result;
    }
  }

  // Documented fallback: group a non-mark code point with any trailing Unicode marks.
  const matches = normalized.match(/\P{M}\p{M}*|\p{M}+/gu);
  return matches ?? Array.from(normalized);
}

/**
 * Return the number of visible grapheme clusters in an NFC-normalized string.
 */
export function graphemeLength(input: string): number {
  return segmentGraphemes(input).length;
}

/**
 * Normalize whitespace and line breaks in target text so words are cleanly
 * separated by single spaces while preserving NFC Vietnamese diacritics.
 */
export function normalizeTargetText(input: string): string {
  return normalizeNFC(input)
    .replace(/\r\n?/g, ' ')
    .replace(/\t+/g, ' ')
    .replace(/\n+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();
}

/**
 * Normalize live user input from the textarea:
 * - Convert CRLF/LF/tab to single space (consistent with target text)
 * - Collapse multiple consecutive spaces into a single space to avoid
 *   accidental double-space word skipping
 * - Preserve a single trailing space (word boundary signal)
 * - Apply Unicode NFC normalization
 */
export function normalizeTypedInput(input: string): string {
  return normalizeNFC(input)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .replace(/^ +/, '');
}
