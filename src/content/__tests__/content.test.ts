import { describe, expect, it } from 'vitest';
import { generateTestContent } from '../generator';
import { VIETNAMESE_PASSAGES } from '../passages';
import { VIETNAMESE_SENTENCES } from '../sentences';
import { VIETNAMESE_WORDS } from '../words';

describe('Vietnamese content library and deterministic generator', () => {
  it('meets minimum local content library thresholds', () => {
    expect(VIETNAMESE_WORDS.length).toBeGreaterThanOrEqual(250);
    expect(VIETNAMESE_SENTENCES.length).toBeGreaterThanOrEqual(60);
    expect(VIETNAMESE_PASSAGES.length).toBeGreaterThanOrEqual(20);
  });

  it('produces identical output for the same seed', () => {
    const a = generateTestContent({
      mode: 'words',
      difficulty: 'vua',
      topic: 'all',
      wordCount: 25,
      durationSeconds: 30,
      options: { punctuation: true, uppercase: true, numbers: true },
      seed: 123456,
    });
    const b = generateTestContent({
      mode: 'words',
      difficulty: 'vua',
      topic: 'all',
      wordCount: 25,
      durationSeconds: 30,
      options: { punctuation: true, uppercase: true, numbers: true },
      seed: 123456,
    });
    expect(a.text).toBe(b.text);
    expect(a.words.length).toBe(25);
  });

  it('respects independent punctuation, uppercase, and numbers toggles', () => {
    const plain = generateTestContent({
      mode: 'paragraph',
      difficulty: 'vua',
      topic: 'all',
      wordCount: 25,
      durationSeconds: 30,
      options: { punctuation: false, uppercase: false, numbers: false },
      passageId: 'van-hoa-2',
      seed: 42,
    });
    expect(/[.,;:!?]/.test(plain.text)).toBe(false);
    expect(plain.text).toBe(plain.text.toLocaleLowerCase('vi-VN'));
    expect(/\d/.test(plain.text)).toBe(false);

    const rich = generateTestContent({
      mode: 'paragraph',
      difficulty: 'vua',
      topic: 'all',
      wordCount: 25,
      durationSeconds: 30,
      options: { punctuation: true, uppercase: true, numbers: true },
      passageId: 'van-hoa-2',
      seed: 42,
    });
    expect(/[.,]/.test(rich.text)).toBe(true);
    expect(rich.text).not.toBe(rich.text.toLocaleLowerCase('vi-VN'));
  });
});
