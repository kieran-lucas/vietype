import { beforeEach, describe, expect, it, vi } from 'vitest';
import { evaluateAchievements, isQualifyingResult } from '../../analytics/achievements';
import { computeTopMistypedWords } from '../../analytics/analytics';
import { buildPracticeText } from '../../content/generator';
import { collectMistypedWords } from '../alignment';
import {
  addTestRecord,
  compactSamples,
  getHistoryStorageStatus,
  saveHistory,
} from '../../storage/persistence';
import type { IntervalSample, TestRecord } from '../../types/typing';

function makeRecord(overrides: Partial<TestRecord> = {}): TestRecord {
  return {
    id: `r-${Math.random().toString(36).slice(2, 8)}`,
    completedAt: new Date().toISOString(),
    mode: 'time',
    difficulty: 'vua',
    durationSetting: 30,
    options: { punctuation: false, uppercase: false, numbers: false },
    wpm: 75,
    rawWpm: 78,
    cpm: 375,
    accuracy: 98.5,
    consistency: 88,
    errorCount: 1,
    correctGraphemes: 180,
    incorrectGraphemes: 1,
    totalTypedGraphemes: 185,
    elapsedMs: 30_000,
    samples: [],
    comparabilityKey: 'time:30:vua:---',
    isPersonalBest: false,
    ...overrides,
  };
}

describe('Mistyped words & targeted practice drills', () => {
  it('collects distinct mistyped words without penalizing untouched future words', () => {
    const target = ['tiếng', 'Việt', 'trường', 'đại', 'học', 'quốc', 'tế'];
    const typed = 'tieng Việt truong đại ';
    expect(collectMistypedWords(target, typed)).toEqual(['tiếng', 'trường']);
  });

  it('includes the final mistyped word when typed to full length', () => {
    const target = ['nghiên', 'cứu'];
    expect(collectMistypedWords(target, 'nghiên cuu')).toEqual(['cứu']);
    // Unfinished shorter final word is not flagged as mistyped
    expect(collectMistypedWords(target, 'nghiên c')).toEqual([]);
  });

  it('builds a deterministic practice drill with no consecutive duplicate words', () => {
    const a = buildPracticeText(['tiếng', 'trường', 'nghiên'], 999, 24);
    const b = buildPracticeText(['tiếng', 'trường', 'nghiên'], 999, 24);
    expect(a).toBe(b);
    const tokens = a.split(' ');
    expect(tokens.length).toBe(24);
    for (let i = 1; i < tokens.length; i++) {
      expect(tokens[i]).not.toBe(tokens[i - 1]);
    }
  });

  it('aggregates most frequently mistyped words across history', () => {
    const records = [
      makeRecord({ mistypedWords: ['nghiên', 'chuyển'] }),
      makeRecord({ mistypedWords: ['chuyển', 'tưởng'] }),
      makeRecord({ mistypedWords: ['chuyển'] }),
    ];
    expect(computeTopMistypedWords(records)).toEqual([
      { word: 'chuyển', count: 3 },
      { word: 'nghiên', count: 1 },
      { word: 'tưởng', count: 1 },
    ]);
  });
});

describe('Storage compaction, quota resilience, and qualifying achievements', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('downsamples long interval series cleanly while keeping first and last points', () => {
    const samples: IntervalSample[] = Array.from({ length: 300 }, (_, i) => ({
      second: i + 1,
      wpm: 60,
      rawWpm: 62,
      errors: 0,
      correctGraphemes: (i + 1) * 5,
      totalGraphemes: (i + 1) * 5,
    }));
    const compacted = compactSamples(samples, 120);
    expect(compacted.length).toBe(120);
    expect(compacted[0]!.second).toBe(1);
    expect(compacted[compacted.length - 1]!.second).toBe(300);
  });

  it('trims older chart samples on QuotaExceededError instead of losing the newest record', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    let calls = 0;
    setItem.mockImplementation(() => {
      calls++;
      if (calls === 1) {
        throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      }
    });

    const sample: IntervalSample = {
      second: 1,
      wpm: 70,
      rawWpm: 70,
      errors: 0,
      correctGraphemes: 6,
      totalGraphemes: 6,
    };
    const many = Array.from({ length: 210 }, (_, i) =>
      makeRecord({
        id: `old-${i}`,
        completedAt: new Date(Date.now() - (i + 1) * 60_000).toISOString(),
        samples: [sample],
      }),
    );

    const { records } = addTestRecord(many, makeRecord({ id: 'newest', samples: [sample] }));
    expect(getHistoryStorageStatus()).toBe('trimmed');
    expect(records[0]!.id).toBe('newest');
    expect(records[0]!.samples.length).toBe(1);
    expect(records[205]!.samples.length).toBe(0);
  });

  it('reports failed status if storage rejects every write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError', 'QuotaExceededError');
    });
    saveHistory([makeRecord()]);
    expect(getHistoryStorageStatus()).toBe('failed');
  });

  it('requires at least 5 seconds and 30 graphemes before unlocking speed/accuracy achievements', () => {
    const tooShort = makeRecord({
      wpm: 150,
      accuracy: 100,
      consistency: 95,
      elapsedMs: 2000,
      totalTypedGraphemes: 25,
    });
    expect(isQualifyingResult(tooShort)).toBe(false);
    const ach = evaluateAchievements([tooShort]);
    expect(ach.find((a) => a.id === 'first-test')?.unlocked).toBe(true);
    expect(ach.find((a) => a.id === 'speed-40')?.unlocked).toBe(false);
    expect(ach.find((a) => a.id === 'accuracy-100')?.unlocked).toBe(false);
  });
});
