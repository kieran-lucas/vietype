export type TestMode = 'time' | 'words' | 'paragraph' | 'custom';

export type Difficulty = 'de' | 'vua' | 'kho';

export type Topic =
  | 'doi-song'
  | 'cong-nghe'
  | 'khoa-hoc'
  | 'thien-nhien'
  | 'van-hoa'
  | 'du-lich'
  | 'giao-duc'
  | 'xa-hoi';

export interface ContentOptions {
  punctuation: boolean;
  uppercase: boolean;
  numbers: boolean;
}

export type TestStatus = 'idle' | 'running' | 'completed';

export type GraphemeState =
  | 'untyped'
  | 'correct'
  | 'incorrect'
  | 'current'
  | 'provisional';

export interface RenderedGrapheme {
  char: string;
  state: GraphemeState;
  isExtra?: boolean;
}

export interface RenderedWord {
  wordIndex: number;
  targetWord: string;
  typedWord: string;
  isCommitted: boolean;
  isActive: boolean;
  isProvisional: boolean;
  graphemes: RenderedGrapheme[];
  hasError: boolean;
}

export interface IntervalSample {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
  correctGraphemes: number;
  totalGraphemes: number;
}

export interface WordAlignmentResult {
  correct: number;
  substitutions: number;
  insertions: number;
  deletions: number;
  errors: number;
  typedGraphemes: number;
  targetGraphemesEvaluated: number;
}

export interface ScoringResult {
  wpm: number;
  rawWpm: number;
  cpm: number;
  accuracy: number;
  errorCount: number;
  correctGraphemes: number;
  incorrectGraphemes: number;
  missedGraphemes: number;
  extraGraphemes: number;
  totalTypedGraphemes: number;
  consistency: number | null;
  elapsedMs: number;
}

export interface TestConfig {
  mode: TestMode;
  durationSeconds: number;
  wordCount: number;
  difficulty: Difficulty;
  topic: Topic | 'all';
  passageId?: string;
  options: ContentOptions;
  customText: string;
  seed?: number;
}

export interface TestRecord {
  id: string;
  completedAt: string;
  mode: TestMode;
  difficulty: Difficulty;
  durationSetting?: number;
  wordCountSetting?: number;
  passageId?: string;
  passageTitle?: string;
  topic?: Topic | 'all';
  options: ContentOptions;
  seed?: number;
  wpm: number;
  rawWpm: number;
  cpm: number;
  accuracy: number;
  consistency: number | null;
  errorCount: number;
  correctGraphemes: number;
  incorrectGraphemes: number;
  totalTypedGraphemes: number;
  elapsedMs: number;
  samples: IntervalSample[];
  /** Distinct target words that were committed with an error (for targeted practice). */
  mistypedWords?: string[];
  comparabilityKey: string;
  isPersonalBest: boolean;
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type FontSizeOption = 'small' | 'medium' | 'large';
export type TextDensityOption = 'compact' | 'comfortable' | 'spacious';
export type CaretStyleOption = 'line' | 'block' | 'underline';

export interface UserSettings {
  theme: ThemePreference;
  fontSize: FontSizeOption;
  textDensity: TextDensityOption;
  caretStyle: CaretStyleOption;
  soundEnabled: boolean;
  soundVolume: number;
  reducedMotion: boolean;
  defaultMode: TestMode;
  defaultDifficulty: Difficulty;
}

export interface WeeklyGoals {
  targetTests: number;
  targetMinutes: number;
  targetWpm: number;
  targetAccuracy: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'milestone' | 'speed' | 'accuracy' | 'consistency';
  unlocked: boolean;
  unlockedAt?: string;
  progressCurrent: number;
  progressTarget: number;
  unit: string;
}

export interface CustomTextValidation {
  valid: boolean;
  error?: string;
  normalizedText: string;
  wordCount: number;
  graphemeCount: number;
}
