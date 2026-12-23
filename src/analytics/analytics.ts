import type { Difficulty, TestMode, TestRecord } from '../types/typing';
import { round1 } from '../engine/scoring';

export type TimePeriodFilter = 'all' | '7d' | '30d' | '90d';

export interface AnalyticsFilters {
  period: TimePeriodFilter;
  mode: TestMode | 'all';
  difficulty: Difficulty | 'all';
  duration: number | 'all';
}

export interface AnalyticsSummary {
  totalTests: number;
  bestWpm: number | null;
  averageWpm: number | null;
  averageAccuracy: number | null;
  averageConsistency: number | null;
  totalActiveMs: number;
  trendPoints: Array<{
    index: number;
    label: string;
    dateIso: string;
    wpm: number;
    rawWpm: number;
    accuracy: number;
  }>;
  weeklyBars: Array<{
    dayLabel: string;
    dateKey: string;
    tests: number;
    avgWpm: number;
    totalMinutes: number;
  }>;
  wpmDistribution: Array<{
    bucket: string;
    min: number;
    max: number;
    count: number;
  }>;
  byMode: Array<{
    mode: TestMode;
    tests: number;
    avgWpm: number;
    bestWpm: number;
    avgAccuracy: number;
  }>;
  byDifficulty: Array<{
    difficulty: Difficulty;
    tests: number;
    avgWpm: number;
    bestWpm: number;
    avgAccuracy: number;
  }>;
  /** Most frequently mistyped words across the filtered records. */
  topMistypedWords: Array<{ word: string; count: number }>;
}

export interface PersonalRecordEntry {
  comparabilityKey: string;
  record: TestRecord;
}

export function filterHistory(
  records: TestRecord[],
  filters: AnalyticsFilters,
  nowMs = Date.now(),
): TestRecord[] {
  const cutoffMs =
    filters.period === '7d'
      ? nowMs - 7 * 86_400_000
      : filters.period === '30d'
        ? nowMs - 30 * 86_400_000
        : filters.period === '90d'
          ? nowMs - 90 * 86_400_000
          : 0;

  return records.filter((r) => {
    if (cutoffMs > 0 && Date.parse(r.completedAt) < cutoffMs) {
      return false;
    }
    if (filters.mode !== 'all' && r.mode !== filters.mode) {
      return false;
    }
    if (filters.difficulty !== 'all' && r.difficulty !== filters.difficulty) {
      return false;
    }
    if (
      filters.duration !== 'all' &&
      (r.mode !== 'time' || r.durationSetting !== filters.duration)
    ) {
      return false;
    }
    return true;
  });
}

export function computeAnalytics(
  records: TestRecord[],
  nowMs = Date.now(),
): AnalyticsSummary {
  if (records.length === 0) {
    return {
      totalTests: 0,
      bestWpm: null,
      averageWpm: null,
      averageAccuracy: null,
      averageConsistency: null,
      totalActiveMs: 0,
      trendPoints: [],
      weeklyBars: buildLast7DaysSkeleton(nowMs),
      wpmDistribution: [],
      byMode: [],
      byDifficulty: [],
      topMistypedWords: [],
    };
  }

  const chronological = [...records].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt),
  );

  let bestWpm = 0;
  let sumWpm = 0;
  let sumAcc = 0;
  let sumCons = 0;
  let consCount = 0;
  let totalActiveMs = 0;

  for (const r of chronological) {
    if (r.wpm > bestWpm) bestWpm = r.wpm;
    sumWpm += r.wpm;
    sumAcc += r.accuracy;
    totalActiveMs += r.elapsedMs;
    if (r.consistency !== null) {
      sumCons += r.consistency;
      consCount++;
    }
  }

  const recentSlice = chronological.slice(-30);
  const trendPoints = recentSlice.map((r, idx) => ({
    index: idx + 1,
    label: formatShortDate(r.completedAt),
    dateIso: r.completedAt,
    wpm: r.wpm,
    rawWpm: r.rawWpm,
    accuracy: r.accuracy,
  }));

  // Last 7 days performance
  const weeklyBars = buildLast7DaysSkeleton(nowMs);
  const dayMap = new Map(weeklyBars.map((d) => [d.dateKey, { count: 0, wpmSum: 0, msSum: 0 }]));
  for (const r of chronological) {
    const key = toLocalDateKey(new Date(r.completedAt));
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.count++;
      bucket.wpmSum += r.wpm;
      bucket.msSum += r.elapsedMs;
    }
  }
  for (const bar of weeklyBars) {
    const b = dayMap.get(bar.dateKey)!;
    bar.tests = b.count;
    bar.avgWpm = b.count > 0 ? round1(b.wpmSum / b.count) : 0;
    bar.totalMinutes = round1(b.msSum / 60_000);
  }

  // WPM distribution buckets (10-WPM wide)
  const minWpm = Math.floor(Math.min(...chronological.map((r) => r.wpm)) / 10) * 10;
  const maxWpm = Math.max(minWpm + 20, Math.ceil(bestWpm / 10) * 10);
  const wpmDistribution: AnalyticsSummary['wpmDistribution'] = [];
  for (let start = minWpm; start < maxWpm; start += 10) {
    const end = start + 10;
    const count = chronological.filter((r) =>
      end === maxWpm ? r.wpm >= start && r.wpm <= end : r.wpm >= start && r.wpm < end,
    ).length;
    wpmDistribution.push({
      bucket: `${start}–${end}`,
      min: start,
      max: end,
      count,
    });
  }

  // Breakdown by mode
  const modes: TestMode[] = ['time', 'words', 'paragraph', 'custom'];
  const byMode = modes
    .map((mode) => {
      const subset = chronological.filter((r) => r.mode === mode);
      if (subset.length === 0) return null;
      return {
        mode,
        tests: subset.length,
        avgWpm: round1(subset.reduce((s, r) => s + r.wpm, 0) / subset.length),
        bestWpm: Math.max(...subset.map((r) => r.wpm)),
        avgAccuracy: round1(subset.reduce((s, r) => s + r.accuracy, 0) / subset.length),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // Breakdown by difficulty
  const difficulties: Difficulty[] = ['de', 'vua', 'kho'];
  const byDifficulty = difficulties
    .map((difficulty) => {
      const subset = chronological.filter((r) => r.difficulty === difficulty);
      if (subset.length === 0) return null;
      return {
        difficulty,
        tests: subset.length,
        avgWpm: round1(subset.reduce((s, r) => s + r.wpm, 0) / subset.length),
        bestWpm: Math.max(...subset.map((r) => r.wpm)),
        avgAccuracy: round1(subset.reduce((s, r) => s + r.accuracy, 0) / subset.length),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    totalTests: chronological.length,
    bestWpm: round1(bestWpm),
    averageWpm: round1(sumWpm / chronological.length),
    averageAccuracy: round1(sumAcc / chronological.length),
    averageConsistency: consCount > 0 ? round1(sumCons / consCount) : null,
    totalActiveMs,
    trendPoints,
    weeklyBars,
    wpmDistribution,
    byMode,
    byDifficulty,
    topMistypedWords: computeTopMistypedWords(chronological),
  };
}

export function computeTopMistypedWords(
  records: TestRecord[],
  limit = 12,
): Array<{ word: string; count: number }> {
  const counts = new Map<string, number>();
  for (const r of records) {
    for (const w of r.mistypedWords ?? []) {
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word, 'vi'))
    .slice(0, limit);
}

/**
 * Extract independent personal bests grouped by comparabilityKey.
 * Excludes custom mode from standardized records.
 */
export function getPersonalRecords(records: TestRecord[]): PersonalRecordEntry[] {
  const bestMap = new Map<string, TestRecord>();
  for (const r of records) {
    if (r.mode === 'custom') continue;
    const prev = bestMap.get(r.comparabilityKey);
    if (!prev || r.wpm > prev.wpm) {
      bestMap.set(r.comparabilityKey, r);
    }
  }
  return Array.from(bestMap.entries())
    .map(([comparabilityKey, record]) => ({ comparabilityKey, record }))
    .sort((a, b) => b.record.wpm - a.record.wpm);
}

/**
 * Find comparable personal best and previous comparable attempt for a given test record.
 */
export function getComparableContext(
  allRecords: TestRecord[],
  currentRecord: TestRecord,
): {
  comparableBest: TestRecord | null;
  previousComparable: TestRecord | null;
  wpmDeltaFromPrevious: number | null;
  accuracyDeltaFromPrevious: number | null;
} {
  if (currentRecord.mode === 'custom') {
    return {
      comparableBest: null,
      previousComparable: null,
      wpmDeltaFromPrevious: null,
      accuracyDeltaFromPrevious: null,
    };
  }

  const comparable = allRecords
    .filter(
      (r) =>
        r.comparabilityKey === currentRecord.comparabilityKey &&
        r.id !== currentRecord.id,
    )
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

  const previousComparable = comparable[0] ?? null;
  let comparableBest: TestRecord | null = currentRecord;
  for (const r of comparable) {
    if (r.wpm > comparableBest.wpm) {
      comparableBest = r;
    }
  }

  return {
    comparableBest,
    previousComparable,
    wpmDeltaFromPrevious: previousComparable
      ? round1(currentRecord.wpm - previousComparable.wpm)
      : null,
    accuracyDeltaFromPrevious: previousComparable
      ? round1(currentRecord.accuracy - previousComparable.accuracy)
      : null,
  };
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildLast7DaysSkeleton(nowMs: number): AnalyticsSummary['weeklyBars'] {
  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const result: AnalyticsSummary['weeklyBars'] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(nowMs - offset * 86_400_000);
    result.push({
      dayLabel: dayNames[d.getDay()] ?? '',
      dateKey: toLocalDateKey(d),
      tests: 0,
      avgWpm: 0,
      totalMinutes: 0,
    });
  }
  return result;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDateTimeVi(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatNumberVi(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatDurationCompact(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) {
    return `${totalSec} giây`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) {
    return secs > 0 ? `${mins}p ${secs}s` : `${mins} phút`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}g ${remMins}p` : `${hrs} giờ`;
}
