import { describe, expect, it } from 'vitest';
import {
  buildComparabilityKey,
  calculateConsistency,
  calculateMetrics,
} from '../scoring';
import {
  createSession,
  handleCompositionEnd,
  handleCompositionStart,
  handleCompositionUpdate,
  handleInputChange,
  handleTimerTick,
} from '../session';
import {
  validateCustomDuration,
  validateCustomText,
  validateCustomWordCount,
} from '../testStateMachine';
import type { IntervalSample } from '../../types/typing';

describe('Scoring engine', () => {
  it('computes WPM, Raw WPM, CPM, and Accuracy deterministically', () => {
    // 50 graphemes in 30 seconds (0.5 min) => WPM = 50 / 5 / 0.5 = 20, CPM = 100
    const target = 'người Việt Nam nghiên cứu chuyển đổi quốc tế luôn';
    const targetWords = target.split(' ');
    const metrics = calculateMetrics({
      targetWords,
      normalizedTyped: target,
      elapsedMs: 30_000,
      isFinal: true,
      isComposing: false,
    });

    expect(metrics.errorCount).toBe(0);
    expect(metrics.accuracy).toBe(100);
    expect(metrics.wpm).toBeCloseTo(metrics.correctGraphemes / 5 / 0.5, 1);
    expect(metrics.rawWpm).toBe(metrics.wpm);
    expect(metrics.cpm).toBe(Math.round(metrics.correctGraphemes / 0.5));
  });

  it('safeguards against zero elapsed time and empty input', () => {
    const metrics = calculateMetrics({
      targetWords: ['tiếng', 'Việt'],
      normalizedTyped: '',
      elapsedMs: 0,
      isFinal: false,
      isComposing: false,
    });
    expect(metrics.wpm).toBe(0);
    expect(metrics.rawWpm).toBe(0);
    expect(metrics.cpm).toBe(0);
    expect(metrics.accuracy).toBe(100);
    expect(metrics.consistency).toBeNull();
  });

  it('returns null consistency with fewer than 3 interval samples and bounded [0,100] otherwise', () => {
    const twoSamples: IntervalSample[] = [
      { second: 1, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 5, totalGraphemes: 5 },
      { second: 2, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 10, totalGraphemes: 10 },
    ];
    expect(calculateConsistency(twoSamples)).toBeNull();

    const steadySamples: IntervalSample[] = [
      { second: 1, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 5, totalGraphemes: 5 },
      { second: 2, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 10, totalGraphemes: 10 },
      { second: 3, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 15, totalGraphemes: 15 },
      { second: 4, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 20, totalGraphemes: 20 },
    ];
    expect(calculateConsistency(steadySamples)).toBe(100);

    const erraticSamples: IntervalSample[] = [
      { second: 1, wpm: 120, rawWpm: 120, errors: 0, correctGraphemes: 10, totalGraphemes: 10 },
      { second: 2, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 10, totalGraphemes: 10 },
      { second: 3, wpm: 80, rawWpm: 80, errors: 0, correctGraphemes: 20, totalGraphemes: 20 },
      { second: 4, wpm: 60, rawWpm: 60, errors: 0, correctGraphemes: 20, totalGraphemes: 20 },
    ];
    const c = calculateConsistency(erraticSamples)!;
    expect(c).toBeGreaterThanOrEqual(0);
    expect(c).toBeLessThan(50);
  });

  it('builds distinct comparability keys for different modes, durations, difficulties, and options', () => {
    const k1 = buildComparabilityKey({
      mode: 'time',
      difficulty: 'vua',
      durationSetting: 30,
      options: { punctuation: false, uppercase: false, numbers: false },
    });
    const k2 = buildComparabilityKey({
      mode: 'time',
      difficulty: 'vua',
      durationSetting: 60,
      options: { punctuation: false, uppercase: false, numbers: false },
    });
    const k3 = buildComparabilityKey({
      mode: 'words',
      difficulty: 'vua',
      wordCountSetting: 30,
      options: { punctuation: false, uppercase: false, numbers: false },
    });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
  });
});

describe('Typing session state machine, IME composition, and timers', () => {
  it('does not record intermediate errors or trigger premature completion during IME composition', () => {
    let s = createSession({ mode: 'words', targetText: 'tiếng' });
    expect(s.status).toBe('idle');

    // Simulate Telex composition: "tieengs" -> "tiếng"
    s = handleCompositionStart(s, 1000);
    expect(s.status).toBe('running');
    expect(s.isComposing).toBe(true);

    s = handleInputChange(s, 'tieeng', 1200, true);
    s = handleCompositionUpdate(s, 1250);
    // Must not complete prematurely while composing
    expect(s.status).toBe('running');
    const midMetrics = calculateMetrics({
      targetWords: s.targetWords,
      normalizedTyped: s.normalizedTyped,
      elapsedMs: 500,
      isFinal: false,
      isComposing: s.isComposing,
    });
    expect(midMetrics.errorCount).toBe(0);

    // Composition ends with final Vietnamese word "tiếng"
    s = handleCompositionEnd(s, 'tiếng', 1600);
    expect(s.status).toBe('completed');
    expect(s.finalResult?.errorCount).toBe(0);
    expect(s.finalResult?.accuracy).toBe(100);
  });

  it('supports OS IME replacement without composition events (UniKey/EVKey style) and Backspace', () => {
    let s = createSession({ mode: 'words', targetText: 'Nguyễn những' });

    // Incremental non-composition replacement: "Nguye" -> "Nguyễ" -> "Nguyễn"
    s = handleInputChange(s, 'Nguye', 1000, false);
    s = handleInputChange(s, 'Nguyễ', 1100, false);
    s = handleInputChange(s, 'Nguyễn', 1200, false);
    // User accidentally types "x", then presses Backspace
    s = handleInputChange(s, 'Nguyễnx', 1300, false);
    s = handleInputChange(s, 'Nguyễn', 1400, false);
    // Crosses word boundary
    s = handleInputChange(s, 'Nguyễn ', 1500, false);
    // Types second word with replacement
    s = handleInputChange(s, 'Nguyễn nhung', 1700, false);
    s = handleInputChange(s, 'Nguyễn những', 1900, false);

    expect(s.status).toBe('completed');
    expect(s.finalResult?.errorCount).toBe(0);
    expect(s.finalResult?.accuracy).toBe(100);
  });

  it('starts timer only on first text input, expires precisely at deadline, and ignores post-deadline input', () => {
    let s = createSession({
      mode: 'time',
      targetText: 'tiếng Việt trường đại học quốc tế',
      durationSeconds: 15,
    });

    // Ticks while idle do not start timer
    s = handleTimerTick(s, 5000);
    expect(s.status).toBe('idle');
    expect(s.timer.startTimeMs).toBeNull();

    // First input at t=10_000ms starts timer
    s = handleInputChange(s, 'tiếng ', 10_000, false);
    expect(s.status).toBe('running');
    expect(s.timer.startTimeMs).toBe(10_000);

    // At t=25_000ms (15s elapsed), timer expires and freezes
    s = handleTimerTick(s, 25_000);
    expect(s.status).toBe('completed');
    const frozenWpm = s.finalResult?.wpm;
    const frozenChars = s.finalResult?.correctGraphemes;

    // Post-deadline input or compositionend MUST NOT alter frozen result
    s = handleInputChange(s, 'tiếng Việt trường đại học', 25_500, false);
    s = handleCompositionEnd(s, 'tiếng Việt trường đại học quốc tế', 25_600);
    expect(s.finalResult?.wpm).toBe(frozenWpm);
    expect(s.finalResult?.correctGraphemes).toBe(frozenChars);
  });
});

describe('Input validation', () => {
  it('validates custom text for empty, too short, control chars, and max length', () => {
    expect(validateCustomText('   ').valid).toBe(false);
    expect(validateCustomText('một hai').valid).toBe(false);
    expect(validateCustomText('tiếng Việt \x00 lỗi').valid).toBe(false);
    expect(validateCustomText('a '.repeat(2000)).valid).toBe(false);
    const ok = validateCustomText('Trần Anh Đức đang nghiên cứu tiếng Việt.');
    expect(ok.valid).toBe(true);
    expect(ok.wordCount).toBe(8);
  });

  it('validates custom duration and word count bounds', () => {
    expect(validateCustomDuration(4).valid).toBe(false);
    expect(validateCustomDuration(601).valid).toBe(false);
    expect(validateCustomDuration(45).valid).toBe(true);
    expect(validateCustomWordCount(3).valid).toBe(false);
    expect(validateCustomWordCount(301).valid).toBe(false);
    expect(validateCustomWordCount(40).valid).toBe(true);
  });
});
