import { describe, expect, it } from 'vitest';
import { calculateMetrics } from '../scoring';
import { sanitizeTestConfig } from '../../storage/persistence';

describe('Live metric safeguards and saved test config', () => {
  it('reports zero rates before the live minimum elapsed time', () => {
    const m = calculateMetrics({
      targetWords: ['tiếng', 'Việt'],
      normalizedTyped: 'tiếng ',
      elapsedMs: 800,
      isFinal: false,
      isComposing: false,
      minElapsedMs: 1500,
    });
    expect(m.wpm).toBe(0);
    const later = calculateMetrics({
      targetWords: ['tiếng', 'Việt'],
      normalizedTyped: 'tiếng ',
      elapsedMs: 3000,
      isFinal: false,
      isComposing: false,
      minElapsedMs: 1500,
    });
    expect(later.wpm).toBeGreaterThan(0);
  });

  it('sanitizes corrupted saved test configuration', () => {
    const bad = sanitizeTestConfig({
      durationSeconds: 99999,
      wordCount: 'x',
      topic: 'nope',
      options: { punctuation: 'yes', uppercase: true },
    });
    expect(bad.durationSeconds).toBe(30);
    expect(bad.wordCount).toBe(25);
    expect(bad.topic).toBe('all');
    expect(bad.options).toEqual({ punctuation: false, uppercase: true, numbers: false });
    const ok = sanitizeTestConfig({ durationSeconds: 60, wordCount: 50, topic: 'xa-hoi' });
    expect(ok.durationSeconds).toBe(60);
    expect(ok.topic).toBe('xa-hoi');
  });
});
