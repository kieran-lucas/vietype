import type {
  ContentOptions,
  Difficulty,
  IntervalSample,
  TestMode,
  TestRecord,
  Topic,
  UserSettings,
  WeeklyGoals,
} from '../types/typing';
import { buildComparabilityKey } from '../engine/scoring';

export const STORAGE_SCHEMA_VERSION = 1;
const STORAGE_KEY_HISTORY = 'vietky.history.v1';
const STORAGE_KEY_SETTINGS = 'vietky.settings.v1';
const STORAGE_KEY_GOALS = 'vietky.goals.v1';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  fontSize: 'medium',
  textDensity: 'comfortable',
  caretStyle: 'line',
  soundEnabled: false,
  soundVolume: 0.35,
  reducedMotion: false,
  defaultMode: 'time',
  defaultDifficulty: 'vua',
};

export const DEFAULT_WEEKLY_GOALS: WeeklyGoals = {
  targetTests: 10,
  targetMinutes: 15,
  targetWpm: 60,
  targetAccuracy: 95,
};

interface VersionedEnvelope<T> {
  schemaVersion: number;
  updatedAt: string;
  data: T;
}

export interface BackupPayload {
  app: 'ViệtKý';
  schemaVersion: number;
  exportedAt: string;
  history: TestRecord[];
  settings: UserSettings;
  weeklyGoals: WeeklyGoals;
}

function safeReadStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function isValidMode(v: unknown): v is TestMode {
  return v === 'time' || v === 'words' || v === 'paragraph' || v === 'custom';
}

function isValidDifficulty(v: unknown): v is Difficulty {
  return v === 'de' || v === 'vua' || v === 'kho';
}

function isValidSample(v: unknown): v is IntervalSample {
  if (!v || typeof v !== 'object') return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.second === 'number' &&
    Number.isFinite(s.second) &&
    typeof s.wpm === 'number' &&
    Number.isFinite(s.wpm) &&
    typeof s.rawWpm === 'number' &&
    Number.isFinite(s.rawWpm) &&
    typeof s.errors === 'number' &&
    Number.isFinite(s.errors)
  );
}

export function isValidTestRecord(v: unknown): v is TestRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  if (
    typeof r.id !== 'string' ||
    r.id.trim().length === 0 ||
    typeof r.completedAt !== 'string' ||
    Number.isNaN(Date.parse(r.completedAt)) ||
    !isValidMode(r.mode) ||
    !isValidDifficulty(r.difficulty) ||
    typeof r.wpm !== 'number' ||
    !Number.isFinite(r.wpm) ||
    r.wpm < 0 ||
    typeof r.rawWpm !== 'number' ||
    !Number.isFinite(r.rawWpm) ||
    r.rawWpm < 0 ||
    typeof r.cpm !== 'number' ||
    !Number.isFinite(r.cpm) ||
    typeof r.accuracy !== 'number' ||
    !Number.isFinite(r.accuracy) ||
    r.accuracy < 0 ||
    r.accuracy > 100 ||
    (r.consistency !== null &&
      (typeof r.consistency !== 'number' || !Number.isFinite(r.consistency))) ||
    typeof r.errorCount !== 'number' ||
    !Number.isFinite(r.errorCount) ||
    typeof r.elapsedMs !== 'number' ||
    !Number.isFinite(r.elapsedMs) ||
    !r.options ||
    typeof r.options !== 'object'
  ) {
    return false;
  }

  const opt = r.options as Record<string, unknown>;
  if (
    typeof opt.punctuation !== 'boolean' ||
    typeof opt.uppercase !== 'boolean' ||
    typeof opt.numbers !== 'boolean'
  ) {
    return false;
  }

  if (r.samples !== undefined && (!Array.isArray(r.samples) || !r.samples.every(isValidSample))) {
    return false;
  }

  if (
    r.mistypedWords !== undefined &&
    (!Array.isArray(r.mistypedWords) ||
      r.mistypedWords.length > 100 ||
      !r.mistypedWords.every((w) => typeof w === 'string' && w.length > 0 && w.length <= 60))
  ) {
    return false;
  }

  return true;
}

/**
 * Recalculate isPersonalBest flags chronologically per comparabilityKey.
 * Records in 'custom' mode do not compete for standardized personal records.
 */
export function recalculatePersonalBests(records: TestRecord[]): TestRecord[] {
  const chronological = [...records].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt),
  );

  const bestByKey = new Map<string, number>();

  const updated = chronological.map((record) => {
    const key =
      record.comparabilityKey ||
      buildComparabilityKey({
        mode: record.mode,
        difficulty: record.difficulty,
        durationSetting: record.durationSetting,
        wordCountSetting: record.wordCountSetting,
        passageId: record.passageId,
        options: record.options,
      });

    if (record.mode === 'custom') {
      return { ...record, comparabilityKey: key, isPersonalBest: false };
    }

    const currentBest = bestByKey.get(key) ?? -1;
    const isPB = record.wpm > currentBest && record.wpm > 0;
    if (isPB) {
      bestByKey.set(key, record.wpm);
    }

    return {
      ...record,
      comparabilityKey: key,
      isPersonalBest: isPB,
    };
  });

  // Return newest first
  return updated.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
}

export function loadHistory(): TestRecord[] {
  const raw = safeReadStorage(STORAGE_KEY_HISTORY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Partial<VersionedEnvelope<unknown>>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== STORAGE_SCHEMA_VERSION ||
      !Array.isArray(parsed.data)
    ) {
      return [];
    }
    const valid = parsed.data.filter(isValidTestRecord);
    return recalculatePersonalBests(valid);
  } catch {
    return [];
  }
}

export type HistoryStorageStatus = 'ok' | 'trimmed' | 'failed';
let lastHistoryStorageStatus: HistoryStorageStatus = 'ok';

/** Result of the most recent history write (used to warn the user when storage is full). */
export function getHistoryStorageStatus(): HistoryStorageStatus {
  return lastHistoryStorageStatus;
}

export const MAX_STORED_SAMPLES = 120;

/** Downsample interval samples so long tests do not bloat local storage. */
export function compactSamples(
  samples: IntervalSample[],
  max = MAX_STORED_SAMPLES,
): IntervalSample[] {
  if (samples.length <= max) return samples;
  const out: IntervalSample[] = [];
  const step = (samples.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) {
    out.push(samples[Math.round(i * step)]!);
  }
  return out;
}

function writeHistoryEnvelope(records: TestRecord[]): boolean {
  const envelope: VersionedEnvelope<TestRecord[]> = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    data: records,
  };
  return safeWriteStorage(STORAGE_KEY_HISTORY, JSON.stringify(envelope));
}

/**
 * Persist history. When the browser quota is exceeded, the per-second chart samples of
 * older records are dropped progressively (summary metrics are always kept) instead of
 * silently losing the newest result.
 */
export function saveHistory(records: TestRecord[]): TestRecord[] {
  let normalized = recalculatePersonalBests(records);
  if (writeHistoryEnvelope(normalized)) {
    lastHistoryStorageStatus = 'ok';
    return normalized;
  }
  for (const keepDetailed of [200, 50, 10, 0]) {
    normalized = normalized.map((r, idx) =>
      idx < keepDetailed || r.samples.length === 0 ? r : { ...r, samples: [] },
    );
    if (writeHistoryEnvelope(normalized)) {
      lastHistoryStorageStatus = 'trimmed';
      return normalized;
    }
  }
  lastHistoryStorageStatus = 'failed';
  return normalized;
}

export function addTestRecord(
  existing: TestRecord[],
  newRecord: TestRecord,
): { records: TestRecord[]; savedRecord: TestRecord } {
  const compacted = { ...newRecord, samples: compactSamples(newRecord.samples) };
  const updated = saveHistory([compacted, ...existing]);
  const savedRecord = updated.find((r) => r.id === newRecord.id) ?? compacted;
  return { records: updated, savedRecord };
}

export function deleteTestRecord(existing: TestRecord[], id: string): TestRecord[] {
  return saveHistory(existing.filter((r) => r.id !== id));
}

export function loadSettings(): UserSettings {
  const raw = safeReadStorage(STORAGE_KEY_SETTINGS);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<VersionedEnvelope<Partial<UserSettings>>>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== STORAGE_SCHEMA_VERSION ||
      !parsed.data ||
      typeof parsed.data !== 'object'
    ) {
      return { ...DEFAULT_SETTINGS };
    }
    return sanitizeSettings(parsed.data);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function sanitizeSettings(raw: Partial<UserSettings>): UserSettings {
  return {
    theme:
      raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system'
        ? raw.theme
        : DEFAULT_SETTINGS.theme,
    fontSize:
      raw.fontSize === 'small' || raw.fontSize === 'medium' || raw.fontSize === 'large'
        ? raw.fontSize
        : DEFAULT_SETTINGS.fontSize,
    textDensity:
      raw.textDensity === 'compact' ||
      raw.textDensity === 'comfortable' ||
      raw.textDensity === 'spacious'
        ? raw.textDensity
        : DEFAULT_SETTINGS.textDensity,
    caretStyle:
      raw.caretStyle === 'line' ||
      raw.caretStyle === 'block' ||
      raw.caretStyle === 'underline'
        ? raw.caretStyle
        : DEFAULT_SETTINGS.caretStyle,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    soundVolume:
      typeof raw.soundVolume === 'number' &&
      Number.isFinite(raw.soundVolume) &&
      raw.soundVolume >= 0 &&
      raw.soundVolume <= 1
        ? raw.soundVolume
        : DEFAULT_SETTINGS.soundVolume,
    reducedMotion:
      typeof raw.reducedMotion === 'boolean'
        ? raw.reducedMotion
        : DEFAULT_SETTINGS.reducedMotion,
    defaultMode: isValidMode(raw.defaultMode)
      ? raw.defaultMode
      : DEFAULT_SETTINGS.defaultMode,
    defaultDifficulty: isValidDifficulty(raw.defaultDifficulty)
      ? raw.defaultDifficulty
      : DEFAULT_SETTINGS.defaultDifficulty,
  };
}

export function saveSettings(settings: UserSettings): UserSettings {
  const clean = sanitizeSettings(settings);
  const envelope: VersionedEnvelope<UserSettings> = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    data: clean,
  };
  safeWriteStorage(STORAGE_KEY_SETTINGS, JSON.stringify(envelope));
  return clean;
}

export function loadWeeklyGoals(): WeeklyGoals {
  const raw = safeReadStorage(STORAGE_KEY_GOALS);
  if (!raw) return { ...DEFAULT_WEEKLY_GOALS };
  try {
    const parsed = JSON.parse(raw) as Partial<VersionedEnvelope<Partial<WeeklyGoals>>>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== STORAGE_SCHEMA_VERSION ||
      !parsed.data
    ) {
      return { ...DEFAULT_WEEKLY_GOALS };
    }
    return sanitizeWeeklyGoals(parsed.data);
  } catch {
    return { ...DEFAULT_WEEKLY_GOALS };
  }
}

export function sanitizeWeeklyGoals(raw: Partial<WeeklyGoals>): WeeklyGoals {
  const clampInt = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.round(Math.min(max, Math.max(min, v)))
      : fallback;

  return {
    targetTests: clampInt(raw.targetTests, 1, 200, DEFAULT_WEEKLY_GOALS.targetTests),
    targetMinutes: clampInt(raw.targetMinutes, 1, 600, DEFAULT_WEEKLY_GOALS.targetMinutes),
    targetWpm: clampInt(raw.targetWpm, 10, 200, DEFAULT_WEEKLY_GOALS.targetWpm),
    targetAccuracy: clampInt(raw.targetAccuracy, 50, 100, DEFAULT_WEEKLY_GOALS.targetAccuracy),
  };
}

export function saveWeeklyGoals(goals: WeeklyGoals): WeeklyGoals {
  const clean = sanitizeWeeklyGoals(goals);
  const envelope: VersionedEnvelope<WeeklyGoals> = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    data: clean,
  };
  safeWriteStorage(STORAGE_KEY_GOALS, JSON.stringify(envelope));
  return clean;
}

/**
 * Export full local data as a versioned JSON string.
 */
export function exportBackupJson(params: {
  history: TestRecord[];
  settings: UserSettings;
  weeklyGoals: WeeklyGoals;
}): string {
  const payload: BackupPayload = {
    app: 'ViệtKý',
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    history: params.history,
    settings: params.settings,
    weeklyGoals: params.weeklyGoals,
  };
  return JSON.stringify(payload, null, 2);
}

export interface ImportValidationResult {
  valid: boolean;
  error?: string;
  history?: TestRecord[];
  settings?: UserSettings;
  weeklyGoals?: WeeklyGoals;
  importedCount?: number;
}

/**
 * Strictly validate an imported JSON backup before saving anything.
 */
export function parseAndValidateBackupJson(jsonText: string): ImportValidationResult {
  if (!jsonText.trim()) {
    return { valid: false, error: 'Tệp sao lưu trống.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { valid: false, error: 'Định dạng JSON không hợp lệ.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== STORAGE_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Phiên bản dữ liệu không được hỗ trợ (yêu cầu v${STORAGE_SCHEMA_VERSION}).`,
    };
  }

  if (!Array.isArray(obj.history)) {
    return { valid: false, error: 'Thiếu danh sách lịch sử kiểm tra (history).' };
  }

  const validRecords: TestRecord[] = [];
  for (const item of obj.history) {
    if (!isValidTestRecord(item)) {
      return {
        valid: false,
        error: 'Một hoặc nhiều bản ghi lịch sử có dữ liệu không hợp lệ hoặc bị hỏng.',
      };
    }
    validRecords.push(item);
  }

  const settings =
    obj.settings && typeof obj.settings === 'object'
      ? sanitizeSettings(obj.settings as Partial<UserSettings>)
      : undefined;

  const weeklyGoals =
    obj.weeklyGoals && typeof obj.weeklyGoals === 'object'
      ? sanitizeWeeklyGoals(obj.weeklyGoals as Partial<WeeklyGoals>)
      : undefined;

  return {
    valid: true,
    history: recalculatePersonalBests(validRecords),
    settings,
    weeklyGoals,
    importedCount: validRecords.length,
  };
}

const TOPIC_IDS: Topic[] = [
  'doi-song',
  'cong-nghe',
  'khoa-hoc',
  'thien-nhien',
  'van-hoa',
  'du-lich',
  'giao-duc',
  'xa-hoi',
];
const STORAGE_KEY_TEST_CONFIG = 'vietky.testconfig.v1';

export interface SavedTestConfig {
  durationSeconds: number;
  wordCount: number;
  topic: Topic | 'all';
  options: ContentOptions;
}

export const DEFAULT_TEST_CONFIG: SavedTestConfig = {
  durationSeconds: 30,
  wordCount: 25,
  topic: 'all',
  options: { punctuation: false, uppercase: false, numbers: false },
};

export function sanitizeTestConfig(raw: unknown): SavedTestConfig {
  const base = DEFAULT_TEST_CONFIG;
  if (!raw || typeof raw !== 'object') return { ...base, options: { ...base.options } };
  const r = raw as Record<string, unknown>;
  const int = (v: unknown, min: number, max: number, fb: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fb;
  const o = (r.options && typeof r.options === 'object' ? r.options : {}) as Record<
    string,
    unknown
  >;
  return {
    durationSeconds: int(r.durationSeconds, 5, 600, base.durationSeconds),
    wordCount: int(r.wordCount, 5, 300, base.wordCount),
    topic:
      r.topic === 'all' || TOPIC_IDS.includes(r.topic as Topic)
        ? (r.topic as Topic | 'all')
        : 'all',
    options: {
      punctuation: o.punctuation === true,
      uppercase: o.uppercase === true,
      numbers: o.numbers === true,
    },
  };
}

export function loadTestConfig(): SavedTestConfig {
  const raw = safeReadStorage(STORAGE_KEY_TEST_CONFIG);
  if (!raw) return sanitizeTestConfig(null);
  try {
    return sanitizeTestConfig(JSON.parse(raw));
  } catch {
    return sanitizeTestConfig(null);
  }
}

export function saveTestConfig(config: SavedTestConfig): void {
  safeWriteStorage(STORAGE_KEY_TEST_CONFIG, JSON.stringify(sanitizeTestConfig(config)));
}
