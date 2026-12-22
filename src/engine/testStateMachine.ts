import type { CustomTextValidation, TestMode } from '../types/typing';
import { graphemeLength, normalizeTargetText, normalizeTypedInput } from './unicode';

export const CUSTOM_TEXT_MIN_WORDS = 3;
export const CUSTOM_TEXT_MAX_GRAPHEMES = 3000;
export const MIN_CUSTOM_DURATION = 5;
export const MAX_CUSTOM_DURATION = 600;
export const MIN_CUSTOM_WORD_COUNT = 5;
export const MAX_CUSTOM_WORD_COUNT = 300;

/**
 * Validate custom user text before starting a Custom Text test.
 * Checks for empty text, unsupported control characters, minimum length,
 * and excessive length.
 */
export function validateCustomText(raw: string): CustomTextValidation {
  // Reject non-whitespace ASCII/Unicode control characters (excluding \n, \r, \t)
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(raw)) {
    return {
      valid: false,
      error: 'Văn bản chứa ký tự điều khiển không được hỗ trợ.',
      normalizedText: '',
      wordCount: 0,
      graphemeCount: 0,
    };
  }

  const normalized = normalizeTargetText(raw);
  if (normalized.length === 0) {
    return {
      valid: false,
      error: 'Vui lòng nhập hoặc dán đoạn văn bản tiếng Việt trước khi bắt đầu.',
      normalizedText: '',
      wordCount: 0,
      graphemeCount: 0,
    };
  }

  const gCount = graphemeLength(normalized);
  if (gCount > CUSTOM_TEXT_MAX_GRAPHEMES) {
    return {
      valid: false,
      error: `Văn bản quá dài (${gCount} ký tự). Giới hạn tối đa là ${CUSTOM_TEXT_MAX_GRAPHEMES} ký tự.`,
      normalizedText: normalized,
      wordCount: normalized.split(' ').length,
      graphemeCount: gCount,
    };
  }

  const words = normalized.split(' ').filter(Boolean);
  if (words.length < CUSTOM_TEXT_MIN_WORDS) {
    return {
      valid: false,
      error: `Vui lòng nhập ít nhất ${CUSTOM_TEXT_MIN_WORDS} từ để đánh giá chính xác.`,
      normalizedText: normalized,
      wordCount: words.length,
      graphemeCount: gCount,
    };
  }

  return {
    valid: true,
    normalizedText: normalized,
    wordCount: words.length,
    graphemeCount: gCount,
  };
}

/**
 * Validate custom duration in seconds.
 */
export function validateCustomDuration(seconds: number): {
  valid: boolean;
  value: number;
  error?: string;
} {
  if (!Number.isFinite(seconds) || !Number.isInteger(seconds)) {
    return { valid: false, value: 30, error: 'Thời lượng phải là số nguyên.' };
  }
  if (seconds < MIN_CUSTOM_DURATION || seconds > MAX_CUSTOM_DURATION) {
    return {
      valid: false,
      value: Math.min(MAX_CUSTOM_DURATION, Math.max(MIN_CUSTOM_DURATION, seconds)),
      error: `Thời lượng phải từ ${MIN_CUSTOM_DURATION} đến ${MAX_CUSTOM_DURATION} giây.`,
    };
  }
  return { valid: true, value: seconds };
}

/**
 * Validate custom word count.
 */
export function validateCustomWordCount(count: number): {
  valid: boolean;
  value: number;
  error?: string;
} {
  if (!Number.isFinite(count) || !Number.isInteger(count)) {
    return { valid: false, value: 25, error: 'Số từ phải là số nguyên.' };
  }
  if (count < MIN_CUSTOM_WORD_COUNT || count > MAX_CUSTOM_WORD_COUNT) {
    return {
      valid: false,
      value: Math.min(MAX_CUSTOM_WORD_COUNT, Math.max(MIN_CUSTOM_WORD_COUNT, count)),
      error: `Số từ phải từ ${MIN_CUSTOM_WORD_COUNT} đến ${MAX_CUSTOM_WORD_COUNT} từ.`,
    };
  }
  return { valid: true, value: count };
}

/**
 * Determine whether a non-timed test (words, paragraph, custom) has reached
 * completion.
 *
 * Never triggers completion while an IME composition is active!
 * Completes when:
 * - The user has submitted the final word (typed a space after the last target word), OR
 * - The user has typed the exact final target word (matching NFC) with all prior words attempted.
 */
export function shouldCompleteByText(params: {
  mode: TestMode;
  targetWords: string[];
  rawTyped: string;
  isComposing: boolean;
}): boolean {
  const { mode, targetWords, rawTyped, isComposing } = params;
  if (mode === 'time' || isComposing || targetWords.length === 0) {
    return false;
  }

  const normalized = normalizeTypedInput(rawTyped);
  if (normalized.length === 0) {
    return false;
  }

  const endsWithSpace = normalized.endsWith(' ');
  const tokens = normalized.split(' ');
  const targetCount = targetWords.length;

  // User submitted the final word with a trailing space
  if (endsWithSpace && tokens.length - 1 >= targetCount) {
    return true;
  }

  // User typed more word tokens than target words
  if (tokens.length > targetCount) {
    return true;
  }

  // User is on the final word and matched it exactly
  if (!endsWithSpace && tokens.length === targetCount) {
    const lastTyped = tokens[targetCount - 1] ?? '';
    const lastTarget = targetWords[targetCount - 1] ?? '';
    if (lastTyped === lastTarget) {
      return true;
    }
  }

  return false;
}

/**
 * Monotonic timer helper using performance.now() (with injectable clock for tests).
 */
export interface MonotonicTimerState {
  startTimeMs: number | null;
  endTimeMs: number | null;
  durationLimitMs: number | null;
}

export function createTimerState(durationSeconds: number | null): MonotonicTimerState {
  return {
    startTimeMs: null,
    endTimeMs: null,
    durationLimitMs: durationSeconds !== null ? durationSeconds * 1000 : null,
  };
}

export function startTimer(
  state: MonotonicTimerState,
  nowMs: number,
): MonotonicTimerState {
  if (state.startTimeMs !== null) return state;
  return {
    ...state,
    startTimeMs: nowMs,
  };
}

export function getElapsedMs(state: MonotonicTimerState, nowMs: number): number {
  if (state.startTimeMs === null) return 0;
  const reference = state.endTimeMs ?? nowMs;
  const rawElapsed = Math.max(0, reference - state.startTimeMs);
  if (state.durationLimitMs !== null) {
    return Math.min(rawElapsed, state.durationLimitMs);
  }
  return rawElapsed;
}

export function getRemainingMs(state: MonotonicTimerState, nowMs: number): number | null {
  if (state.durationLimitMs === null) return null;
  const elapsed = getElapsedMs(state, nowMs);
  return Math.max(0, state.durationLimitMs - elapsed);
}

export function isTimerExpired(state: MonotonicTimerState, nowMs: number): boolean {
  if (state.durationLimitMs === null || state.startTimeMs === null) {
    return false;
  }
  return nowMs - state.startTimeMs >= state.durationLimitMs;
}

export function freezeTimer(
  state: MonotonicTimerState,
  nowMs: number,
): MonotonicTimerState {
  if (state.endTimeMs !== null) return state;
  const end =
    state.startTimeMs !== null && state.durationLimitMs !== null
      ? Math.min(nowMs, state.startTimeMs + state.durationLimitMs)
      : nowMs;
  return {
    ...state,
    endTimeMs: end,
  };
}
