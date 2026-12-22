import { beforeEach, describe, expect, it } from 'vitest';
import {
  evaluateAchievements,
  evaluateWeeklyGoalProgress,
} from '../../analytics/achievements';
import {
  computeAnalytics,
  filterHistory,
  getPersonalRecords,
} from '../../analytics/analytics';
import {
  DEFAULT_SETTINGS,
  DEFAULT_WEEKLY_GOALS,
  addTestRecord,
  deleteTestRecord,
  exportBackupJson,
  loadHistory,
  loadSettings,
  parseAndValidateBackupJson,
  saveSettings,
} from '../persistence';
import type { TestRecord } from '../../types/typing';

function makeRecord(overrides: Partial<TestRecord> = {}): TestRecord {
  return {
    id: `r-${Math.random().toString(36).slice(2, 8)}`,
    completedAt: new Date().toISOString(),
    mode: 'time',
    difficulty: 'vua',
    durationSetting: 30,
    options: { punctuation: false, uppercase: false, numbers: false },
    wpm: 62,
    rawWpm: 65,
    cpm: 310,
    accuracy: 98.2,
    consistency: 88,
    errorCount: 2,
    correctGraphemes: 155,
    incorrectGraphemes: 2,
    totalTypedGraphemes: 162,
    elapsedMs: 30_000,
    samples: [],
    comparabilityKey: 'time:30:vua:---',
    isPersonalBest: false,
    ...overrides,
  };
}

describe('Persistence, Personal Records, Import/Export, and Analytics', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('tracks personal bests independently per comparabilityKey and recalculates on delete', () => {
    const r1 = makeRecord({ id: '1', wpm: 50, completedAt: '2026-12-01T10:00:00Z' });
    const r2 = makeRecord({ id: '2', wpm: 72, completedAt: '2026-12-02T10:00:00Z' });
    const r3 = makeRecord({
      id: '3',
      wpm: 90,
      mode: 'custom',
      comparabilityKey: 'custom',
      completedAt: '2026-12-03T10:00:00Z',
    });

    let records: TestRecord[] = [];
    records = addTestRecord(records, r1).records;
    records = addTestRecord(records, r2).records;
    records = addTestRecord(records, r3).records;

    const pbs = getPersonalRecords(records);
    expect(pbs).toHaveLength(1);
    expect(pbs[0]!.record.id).toBe('2');
    expect(pbs[0]!.record.wpm).toBe(72);

    // Deleting r2 promotes r1 back to PB for time:30:vua
    const afterDelete = deleteTestRecord(records, '2');
    const pbsAfter = getPersonalRecords(afterDelete);
    expect(pbsAfter).toHaveLength(1);
    expect(pbsAfter[0]!.record.id).toBe('1');
  });

  it('handles corrupted or outdated localStorage gracefully', () => {
    window.localStorage.setItem('vietky.history.v1', '{broken-json');
    expect(loadHistory()).toEqual([]);

    window.localStorage.setItem(
      'vietky.history.v1',
      JSON.stringify({ schemaVersion: 99, data: [makeRecord()] }),
    );
    expect(loadHistory()).toEqual([]);
  });

  it('validates exported and imported JSON backups strictly', () => {
    const rec = makeRecord({ id: 'exp-1', wpm: 84 });
    const json = exportBackupJson({
      history: [rec],
      settings: { ...DEFAULT_SETTINGS, theme: 'dark' },
      weeklyGoals: DEFAULT_WEEKLY_GOALS,
    });

    const ok = parseAndValidateBackupJson(json);
    expect(ok.valid).toBe(true);
    expect(ok.importedCount).toBe(1);
    expect(ok.settings?.theme).toBe('dark');

    expect(parseAndValidateBackupJson('not json').valid).toBe(false);
    expect(
      parseAndValidateBackupJson(JSON.stringify({ schemaVersion: 2, history: [] })).valid,
    ).toBe(false);
    expect(
      parseAndValidateBackupJson(
        JSON.stringify({ schemaVersion: 1, history: [{ id: '', wpm: -5 }] }),
      ).valid,
    ).toBe(false);
  });

  it('persists theme and user settings', () => {
    saveSettings({ ...DEFAULT_SETTINGS, theme: 'dark', fontSize: 'large' });
    const loaded = loadSettings();
    expect(loaded.theme).toBe('dark');
    expect(loaded.fontSize).toBe('large');
  });

  it('computes accurate analytics, filters, achievements, and weekly goals', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    const recs = [
      makeRecord({ id: 'a', wpm: 45, accuracy: 96, completedAt: '2026-12-20T10:00:00Z' }),
      makeRecord({
        id: 'b',
        wpm: 82,
        accuracy: 99,
        consistency: 90,
        mode: 'words',
        wordCountSetting: 25,
        comparabilityKey: 'words:25:vua:---',
        completedAt: '2026-12-21T10:00:00Z',
      }),
    ];

    const filteredTime = filterHistory(
      recs,
      { period: '7d', mode: 'time', difficulty: 'all', duration: 'all' },
      now,
    );
    expect(filteredTime).toHaveLength(1);

    const summary = computeAnalytics(recs, now);
    expect(summary.totalTests).toBe(2);
    expect(summary.bestWpm).toBe(82);
    expect(summary.averageWpm).toBe(63.5);

    const achievements = evaluateAchievements(recs, now);
    expect(achievements.find((a) => a.id === 'first-test')?.unlocked).toBe(true);
    expect(achievements.find((a) => a.id === 'speed-80')?.unlocked).toBe(true);
    expect(achievements.find((a) => a.id === 'speed-100')?.unlocked).toBe(false);
    expect(achievements.find((a) => a.id === 'accuracy-98')?.unlocked).toBe(true);

    const weekProg = evaluateWeeklyGoalProgress(recs, DEFAULT_WEEKLY_GOALS, now);
    expect(weekProg.testsCompleted).toBe(2);
    expect(weekProg.bestWpmThisWeek).toBe(82);
  });
});
