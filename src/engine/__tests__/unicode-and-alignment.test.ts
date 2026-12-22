import { describe, expect, it } from 'vitest';
import {
  alignCompletedWord,
  alignDocument,
  alignUnfinishedWord,
  buildRenderedWords,
} from '../alignment';
import {
  graphemeLength,
  normalizeNFC,
  normalizeTargetText,
  segmentGraphemes,
} from '../unicode';

const REQUIRED_VIETNAMESE_PHRASES = [
  'tiếng Việt',
  'trường đại học',
  'người Việt Nam',
  'Nguyễn',
  'những',
  'tưởng tượng',
  'nghiên cứu',
  'chuyển đổi',
  'quốc tế',
  'Trần Anh Đức',
];

describe('Unicode normalization and grapheme segmentation', () => {
  it('treats NFC and NFD forms of required Vietnamese phrases identically', () => {
    for (const phrase of REQUIRED_VIETNAMESE_PHRASES) {
      const nfc = phrase.normalize('NFC');
      const nfd = phrase.normalize('NFD');
      expect(normalizeNFC(nfd)).toBe(nfc);
      expect(segmentGraphemes(nfd)).toEqual(segmentGraphemes(nfc));
      expect(graphemeLength(nfd)).toBe(graphemeLength(nfc));
      // Verify fallback segmenter produces the same grapheme count
      expect(segmentGraphemes(nfd, true)).toEqual(segmentGraphemes(nfc));
    }
  });

  it('never equates UTF-16 code unit length of NFD Vietnamese with grapheme length', () => {
    const nfd = 'tiếng Việt'.normalize('NFD');
    expect(nfd.length).toBeGreaterThan(10);
    expect(graphemeLength(nfd)).toBe(10);
  });

  it('normalizes whitespace and newlines cleanly', () => {
    expect(normalizeTargetText('  tiếng\tViệt \r\n  quốc   tế  ')).toBe(
      'tiếng Việt quốc tế',
    );
  });
});

describe('Word-level and grapheme-level alignment', () => {
  it('matches all required Vietnamese phrases with 0 errors in NFC or NFD', () => {
    for (const phrase of REQUIRED_VIETNAMESE_PHRASES) {
      const targetWords = phrase.split(' ');
      const nfdTyped = phrase.normalize('NFD');
      const res = alignDocument(targetWords, normalizeNFC(nfdTyped), {
        isFinal: true,
        isComposing: false,
      });
      expect(res.errors).toBe(0);
      expect(res.correctGraphemes).toBe(graphemeLength(phrase));
    }
  });

  it('prevents a single insertion or deletion in one word from penalizing subsequent words', () => {
    const targetWords = ['người', 'Việt', 'Nam', 'nghiên', 'cứu'];
    // Extra character in word 0 ("ngườii"), rest exact
    const typed = 'ngườii Việt Nam nghiên cứu';
    const res = alignDocument(targetWords, typed, {
      isFinal: true,
      isComposing: false,
    });
    expect(res.insertions).toBe(1);
    expect(res.substitutions).toBe(0);
    expect(res.deletions).toBe(0);
    expect(res.errors).toBe(1);
  });

  it('counts missing characters in completed words as deletions/errors', () => {
    const res = alignCompletedWord('trường', 'trườ');
    expect(res.correct).toBe(4);
    expect(res.deletions).toBe(2);
    expect(res.errors).toBe(2);
  });

  it('does not penalize untouched future target words in timed tests', () => {
    const targetWords = ['chuyển', 'đổi', 'quốc', 'tế', 'tưởng', 'tượng'];
    const typed = 'chuyển đổi ';
    const res = alignDocument(targetWords, typed, {
      isFinal: true,
      isComposing: false,
    });
    expect(res.errors).toBe(0);
    // "chuyển" (6) + space (1) + "đổi" (3) + space (1) = 11
    expect(res.correctGraphemes).toBe(11);
  });

  it('evaluates only the attempted prefix of an unfinished final word', () => {
    const res = alignUnfinishedWord('tưởng', 'tưở');
    expect(res.correct).toBe(3);
    expect(res.errors).toBe(0);
    expect(res.deletions).toBe(0);
  });

  it('handles uppercase, punctuation, numbers, and diacritics accurately', () => {
    const targetWords = ['Trần', 'Anh', 'Đức,', '2026!'];
    const typed = 'Trần Anh Đức, 2026!';
    const res = alignDocument(targetWords, typed, {
      isFinal: true,
      isComposing: false,
    });
    expect(res.errors).toBe(0);
    expect(res.correctGraphemes).toBe(graphemeLength('Trần Anh Đức, 2026!'));
  });

  it('marks active IME composition characters as provisional rather than incorrect', () => {
    const rendered = buildRenderedWords(['tiếng', 'Việt'], 'tieeng', {
      isComposing: true,
      isCompleted: false,
    });
    const firstWord = rendered.words[0]!;
    expect(firstWord.graphemes.some((g) => g.state === 'incorrect')).toBe(false);
    expect(firstWord.graphemes.some((g) => g.state === 'provisional')).toBe(true);
  });
});
