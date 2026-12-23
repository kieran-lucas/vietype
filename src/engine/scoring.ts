import type {
  ContentOptions,
  Difficulty,
  IntervalSample,
  ScoringResult,
  TestMode,
} from '../types/typing';
import { alignDocument } from './alignment';

const MIN_ELAPSED_MS_FOR_RATE = 250; // Prevent divide-by-zero or absurd spikes in first 250ms

/**
 * Compute deterministic typing metrics from target words, typed input,
 * elapsed active milliseconds, and interval samples.
 *
 * Definitions:
 * - T = elapsedMs / 60_000 (minutes)
 * - C = correctly matched graphemes
 * - R = total graphemes in finalized typed output
 * - E = substitutions + insertions + deletions in attempted target region
 * - WPM = C / 5 / T
 * - Raw WPM = R / 5 / T
 * - CPM = C / T
 * - Accuracy = C / (C + E) * 100
 */
export function calculateMetrics(params: {
  targetWords: string[];
  normalizedTyped: string;
  elapsedMs: number;
  isFinal: boolean;
  isComposing: boolean;
  samples?: IntervalSample[];
  /** Below this elapsed time rates report 0 (default 250ms; live UI uses a larger value). */
  minElapsedMs?: number;
}): ScoringResult {
  const {
    targetWords,
    normalizedTyped,
    elapsedMs,
    isFinal,
    isComposing,
    samples = [],
    minElapsedMs = MIN_ELAPSED_MS_FOR_RATE,
  } = params;

  const alignment = alignDocument(targetWords, normalizedTyped, {
    isFinal,
    isComposing,
  });

  const safeElapsedMs = Math.max(0, elapsedMs);
  const minutes =
    safeElapsedMs >= minElapsedMs ? safeElapsedMs / 60_000 : 0;

  const wpm = minutes > 0 ? alignment.correctGraphemes / 5 / minutes : 0;
  const rawWpm = minutes > 0 ? alignment.totalTypedGraphemes / 5 / minutes : 0;
  const cpm = minutes > 0 ? alignment.correctGraphemes / minutes : 0;

  const denominator = alignment.correctGraphemes + alignment.errors;
  const accuracy =
    denominator > 0
      ? (alignment.correctGraphemes / denominator) * 100
      : normalizedTyped.length === 0
        ? 100
        : 0;

  const consistency = calculateConsistency(samples);

  return {
    wpm: round1(wpm),
    rawWpm: round1(rawWpm),
    cpm: Math.round(cpm),
    accuracy: round1(clamp(accuracy, 0, 100)),
    errorCount: alignment.errors,
    correctGraphemes: alignment.correctGraphemes,
    incorrectGraphemes: alignment.substitutions,
    missedGraphemes: alignment.deletions,
    extraGraphemes: alignment.insertions,
    totalTypedGraphemes: alignment.totalTypedGraphemes,
    consistency,
    elapsedMs: safeElapsedMs,
  };
}

/**
 * Calculate typing consistency from interval-level WPM samples.
 *
 * Uses a bounded coefficient-of-variation formula:
 *   CV = standardDeviation(intervalSpeeds) / mean(intervalSpeeds)
 *   Consistency = clamp((1 - CV) * 100, 0, 100)
 *
 * Returns null when fewer than 3 valid interval samples exist (insufficient data).
 */
export function calculateConsistency(samples: IntervalSample[]): number | null {
  if (samples.length < 3) {
    return null;
  }

  // Derive per-interval incremental WPM from cumulative correctGraphemes
  // so consistency reflects interval-to-interval pacing stability rather than
  // smoothed cumulative averages.
  const intervalSpeeds: number[] = [];
  for (let i = 0; i < samples.length; i++) {
    const curr = samples[i]!;
    const prev = i > 0 ? samples[i - 1]! : null;
    const dt = prev ? curr.second - prev.second : curr.second;
    if (dt <= 0) continue;
    const deltaChars = prev
      ? Math.max(0, curr.correctGraphemes - prev.correctGraphemes)
      : curr.correctGraphemes;
    const intervalWpm = (deltaChars / 5) / (dt / 60);
    intervalSpeeds.push(intervalWpm);
  }

  if (intervalSpeeds.length < 3) {
    return null;
  }

  const mean =
    intervalSpeeds.reduce((sum, val) => sum + val, 0) / intervalSpeeds.length;
  if (mean <= 0.001) {
    return null;
  }

  const variance =
    intervalSpeeds.reduce((sum, val) => sum + (val - mean) ** 2, 0) /
    intervalSpeeds.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;

  return round1(clamp((1 - cv) * 100, 0, 100));
}

/**
 * Build a deterministic comparability key so personal records and deltas
 * are only compared across compatible test settings.
 */
export function buildComparabilityKey(params: {
  mode: TestMode;
  difficulty: Difficulty;
  durationSetting?: number;
  wordCountSetting?: number;
  passageId?: string;
  options: ContentOptions;
}): string {
  const optKey = `${params.options.punctuation ? 'p' : '-'}${
    params.options.uppercase ? 'u' : '-'
  }${params.options.numbers ? 'n' : '-'}`;

  switch (params.mode) {
    case 'time':
      return `time:${params.durationSetting ?? 30}:${params.difficulty}:${optKey}`;
    case 'words':
      return `words:${params.wordCountSetting ?? 25}:${params.difficulty}:${optKey}`;
    case 'paragraph':
      return `paragraph:${params.passageId ?? 'any'}:${params.difficulty}`;
    case 'custom':
      return `custom`;
  }
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
