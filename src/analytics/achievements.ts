import type { Achievement, TestRecord, WeeklyGoals } from '../types/typing';
import { round1 } from '../engine/scoring';

export interface WeeklyGoalProgress {
  testsCompleted: number;
  targetTests: number;
  minutesTyped: number;
  targetMinutes: number;
  bestWpmThisWeek: number;
  targetWpm: number;
  avgAccuracyThisWeek: number | null;
  targetAccuracy: number;
}

/** Results shorter than this are stored but never unlock speed/accuracy milestones. */
export const MIN_QUALIFYING_MS = 5000;
export const MIN_QUALIFYING_GRAPHEMES = 30;

export function isQualifyingResult(r: TestRecord): boolean {
  return r.elapsedMs >= MIN_QUALIFYING_MS && r.totalTypedGraphemes >= MIN_QUALIFYING_GRAPHEMES;
}

/**
 * Compute real-data-only achievements from completed test history.
 */
export function evaluateAchievements(
  allRecords: TestRecord[],
  nowMs = Date.now(),
): Achievement[] {
  const records = allRecords;
  const chronological = [...records].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt),
  );
  const qualifying = chronological.filter(isQualifyingResult);

  const firstTest = chronological[0];
  const maxWpm = qualifying.reduce((m, r) => Math.max(m, r.wpm), 0);
  const firstAtWpm = (threshold: number) =>
    qualifying.find((r) => r.wpm >= threshold)?.completedAt;

  const highAccRecord = qualifying.find(
    (r) => r.accuracy >= 98 && r.totalTypedGraphemes >= 40,
  );
  const perfectAccRecord = qualifying.find(
    (r) => r.accuracy === 100 && r.totalTypedGraphemes >= 40,
  );
  const steadyRecord = qualifying.find(
    (r) => r.consistency !== null && r.consistency >= 85,
  );

  const sevenDaysAgo = nowMs - 7 * 86_400_000;
  const recentWeekTests = chronological.filter(
    (r) => Date.parse(r.completedAt) >= sevenDaysAgo,
  );

  return [
    {
      id: 'first-test',
      title: 'Khởi đầu chuẩn xác',
      description: 'Hoàn thành bài kiểm tra gõ tiếng Việt đầu tiên.',
      category: 'milestone',
      unlocked: chronological.length >= 1,
      unlockedAt: firstTest?.completedAt,
      progressCurrent: Math.min(1, chronological.length),
      progressTarget: 1,
      unit: 'bài',
    },
    {
      id: 'ten-tests',
      title: 'Rèn luyện đều đặn',
      description: 'Hoàn thành tổng cộng 10 bài kiểm tra.',
      category: 'milestone',
      unlocked: chronological.length >= 10,
      unlockedAt: chronological[9]?.completedAt,
      progressCurrent: Math.min(10, chronological.length),
      progressTarget: 10,
      unit: 'bài',
    },
    {
      id: 'weekly-7',
      title: 'Nhịp độ hàng tuần',
      description: 'Hoàn thành ít nhất 7 bài kiểm tra trong vòng 7 ngày.',
      category: 'milestone',
      unlocked: recentWeekTests.length >= 7,
      unlockedAt: recentWeekTests[6]?.completedAt,
      progressCurrent: Math.min(7, recentWeekTests.length),
      progressTarget: 7,
      unit: 'bài/tuần',
    },
    {
      id: 'speed-40',
      title: 'Mốc 40 WPM',
      description: 'Đạt tối thiểu 40 WPM trong một bài kiểm tra hoàn chỉnh.',
      category: 'speed',
      unlocked: maxWpm >= 40,
      unlockedAt: firstAtWpm(40),
      progressCurrent: Math.min(40, round1(maxWpm)),
      progressTarget: 40,
      unit: 'WPM',
    },
    {
      id: 'speed-60',
      title: 'Mốc 60 WPM',
      description: 'Đạt tối thiểu 60 WPM trong một bài kiểm tra hoàn chỉnh.',
      category: 'speed',
      unlocked: maxWpm >= 60,
      unlockedAt: firstAtWpm(60),
      progressCurrent: Math.min(60, round1(maxWpm)),
      progressTarget: 60,
      unit: 'WPM',
    },
    {
      id: 'speed-80',
      title: 'Mốc 80 WPM',
      description: 'Đạt tối thiểu 80 WPM trong một bài kiểm tra hoàn chỉnh.',
      category: 'speed',
      unlocked: maxWpm >= 80,
      unlockedAt: firstAtWpm(80),
      progressCurrent: Math.min(80, round1(maxWpm)),
      progressTarget: 80,
      unit: 'WPM',
    },
    {
      id: 'speed-100',
      title: 'Mốc 100 WPM',
      description: 'Đạt tối thiểu 100 WPM trong một bài kiểm tra hoàn chỉnh.',
      category: 'speed',
      unlocked: maxWpm >= 100,
      unlockedAt: firstAtWpm(100),
      progressCurrent: Math.min(100, round1(maxWpm)),
      progressTarget: 100,
      unit: 'WPM',
    },
    {
      id: 'accuracy-98',
      title: 'Độ chính xác cao',
      description: 'Đạt từ 98% độ chính xác trở lên với tối thiểu 40 ký tự.',
      category: 'accuracy',
      unlocked: Boolean(highAccRecord),
      unlockedAt: highAccRecord?.completedAt,
      progressCurrent: highAccRecord
        ? 98
        : round1(
            qualifying
              .filter((r) => r.totalTypedGraphemes >= 40)
              .reduce((m, r) => Math.max(m, r.accuracy), 0),
          ),
      progressTarget: 98,
      unit: '%',
    },
    {
      id: 'accuracy-100',
      title: 'Không một sai sót',
      description: 'Hoàn thành bài kiểm tra đạt 100% độ chính xác (tối thiểu 40 ký tự).',
      category: 'accuracy',
      unlocked: Boolean(perfectAccRecord),
      unlockedAt: perfectAccRecord?.completedAt,
      progressCurrent: perfectAccRecord
        ? 100
        : round1(
            qualifying
              .filter((r) => r.totalTypedGraphemes >= 40)
              .reduce((m, r) => Math.max(m, r.accuracy), 0),
          ),
      progressTarget: 100,
      unit: '%',
    },
    {
      id: 'consistency-85',
      title: 'Nhịp gõ ổn định',
      description: 'Đạt chỉ số ổn định từ 85% trở lên trong một bài kiểm tra.',
      category: 'consistency',
      unlocked: Boolean(steadyRecord),
      unlockedAt: steadyRecord?.completedAt,
      progressCurrent: round1(
        qualifying.reduce((m, r) => Math.max(m, r.consistency ?? 0), 0),
      ),
      progressTarget: 85,
      unit: '%',
    },
  ];
}

export function evaluateWeeklyGoalProgress(
  records: TestRecord[],
  goals: WeeklyGoals,
  nowMs = Date.now(),
): WeeklyGoalProgress {
  const sevenDaysAgo = nowMs - 7 * 86_400_000;
  const weekRecords = records.filter((r) => Date.parse(r.completedAt) >= sevenDaysAgo);

  const testsCompleted = weekRecords.length;
  const minutesTyped = round1(
    weekRecords.reduce((sum, r) => sum + r.elapsedMs, 0) / 60_000,
  );
  const bestWpmThisWeek =
    weekRecords.length > 0 ? round1(Math.max(...weekRecords.map((r) => r.wpm))) : 0;
  const avgAccuracyThisWeek =
    weekRecords.length > 0
      ? round1(weekRecords.reduce((sum, r) => sum + r.accuracy, 0) / weekRecords.length)
      : null;

  return {
    testsCompleted,
    targetTests: goals.targetTests,
    minutesTyped,
    targetMinutes: goals.targetMinutes,
    bestWpmThisWeek,
    targetWpm: goals.targetWpm,
    avgAccuracyThisWeek,
    targetAccuracy: goals.targetAccuracy,
  };
}
