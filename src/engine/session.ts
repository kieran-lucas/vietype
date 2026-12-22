import type { IntervalSample, ScoringResult, TestMode, TestStatus } from '../types/typing';
import { alignDocument } from './alignment';
import { calculateMetrics } from './scoring';
import {
  createTimerState,
  freezeTimer,
  getElapsedMs,
  isTimerExpired,
  shouldCompleteByText,
  startTimer,
  type MonotonicTimerState,
} from './testStateMachine';
import { normalizeTargetText, normalizeTypedInput } from './unicode';

export interface TypingSessionState {
  status: TestStatus;
  mode: TestMode;
  targetText: string;
  targetWords: string[];
  rawTyped: string;
  normalizedTyped: string;
  /** Snapshot of normalizedTyped frozen at the moment a test completes or deadline hits */
  finalizedTyped: string | null;
  isComposing: boolean;
  timer: MonotonicTimerState;
  samples: IntervalSample[];
  lastSampleSecond: number;
  lastSampleErrors: number;
  finalResult: ScoringResult | null;
}

export function createSession(params: {
  mode: TestMode;
  targetText: string;
  durationSeconds?: number;
}): TypingSessionState {
  const normalizedTarget = normalizeTargetText(params.targetText);
  const targetWords = normalizedTarget.length > 0 ? normalizedTarget.split(' ') : [];
  const durationLimit = params.mode === 'time' ? (params.durationSeconds ?? 30) : null;

  return {
    status: 'idle',
    mode: params.mode,
    targetText: normalizedTarget,
    targetWords,
    rawTyped: '',
    normalizedTyped: '',
    finalizedTyped: null,
    isComposing: false,
    timer: createTimerState(durationLimit),
    samples: [],
    lastSampleSecond: 0,
    lastSampleErrors: 0,
    finalResult: null,
  };
}

/**
 * Transition on compositionstart.
 * Starts the timer on the very first composition activity in idle state,
 * without prematurely scoring intermediate IME characters.
 */
export function handleCompositionStart(
  session: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (session.status === 'completed') {
    return session;
  }

  let next = session;
  if (session.status === 'idle') {
    next = {
      ...session,
      status: 'running',
      timer: startTimer(session.timer, nowMs),
    };
  }

  return {
    ...next,
    isComposing: true,
  };
}

/**
 * Transition on compositionupdate.
 * Keeps isComposing = true and never triggers completion or permanent error counts.
 */
export function handleCompositionUpdate(
  session: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (session.status === 'completed') {
    return session;
  }

  // If timed test expired while composing, freeze immediately at the deadline
  // using the pre-deadline input snapshot.
  if (session.status === 'running' && isTimerExpired(session.timer, nowMs)) {
    return finalizeSession(session, nowMs);
  }

  return {
    ...session,
    isComposing: true,
  };
}

/**
 * Transition on compositionend.
 * Commits the composed textarea value. If the test already expired before
 * compositionend, ignore post-deadline text so it cannot alter the frozen result.
 */
export function handleCompositionEnd(
  session: TypingSessionState,
  value: string,
  nowMs: number,
): TypingSessionState {
  if (session.status === 'completed') {
    return session;
  }

  if (session.status === 'running' && isTimerExpired(session.timer, nowMs)) {
    return finalizeSession({ ...session, isComposing: false }, nowMs);
  }

  return handleInputChange({ ...session, isComposing: false }, value, nowMs, false);
}

/**
 * Transition on textarea input event.
 * Uses the real textarea value as the single source of truth.
 */
export function handleInputChange(
  session: TypingSessionState,
  rawValue: string,
  nowMs: number,
  isComposing: boolean,
): TypingSessionState {
  // Never allow post-completion input to mutate a finished result
  if (session.status === 'completed') {
    return session;
  }

  // If timed test already expired before this input arrived, freeze without
  // accepting the post-deadline input.
  if (session.status === 'running' && isTimerExpired(session.timer, nowMs)) {
    return finalizeSession(session, nowMs);
  }

  const normalizedTyped = normalizeTypedInput(rawValue);

  // Timer starts ONLY when the user enters actual text (not on focus/load)
  let status = session.status;
  let timer = session.timer;
  if (status === 'idle' && (normalizedTyped.length > 0 || rawValue.length > 0)) {
    status = 'running';
    timer = startTimer(timer, nowMs);
  }

  let next: TypingSessionState = {
    ...session,
    status,
    timer,
    rawTyped: rawValue,
    normalizedTyped,
    isComposing,
  };

  // Sample metrics if a whole second has elapsed
  if (status === 'running') {
    next = recordIntervalSamples(next, nowMs);
  }

  // Check completion for non-timed modes (never complete while composing)
  if (
    status === 'running' &&
    shouldCompleteByText({
      mode: next.mode,
      targetWords: next.targetWords,
      rawTyped: rawValue,
      isComposing,
    })
  ) {
    return finalizeSession(next, nowMs);
  }

  return next;
}

/**
 * Periodic tick from requestAnimationFrame / timer loop.
 * Handles interval sampling and precise deadline expiration for timed tests.
 */
export function handleTimerTick(
  session: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (session.status !== 'running') {
    return session;
  }

  if (isTimerExpired(session.timer, nowMs)) {
    return finalizeSession(session, nowMs);
  }

  return recordIntervalSamples(session, nowMs);
}

/**
 * Record 1-second interval samples using monotonic elapsed time.
 * Handles tab throttling by filling the latest elapsed second cleanly.
 */
export function recordIntervalSamples(
  session: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (session.status !== 'running' || session.timer.startTimeMs === null) {
    return session;
  }

  const elapsedMs = getElapsedMs(session.timer, nowMs);
  const currentWholeSecond = Math.floor(elapsedMs / 1000);

  if (currentWholeSecond <= session.lastSampleSecond || currentWholeSecond <= 0) {
    return session;
  }

  const alignment = alignDocument(session.targetWords, session.normalizedTyped, {
    isFinal: false,
    isComposing: session.isComposing,
  });

  const minutes = elapsedMs / 60_000;
  const wpm = minutes > 0 ? Math.round((alignment.correctGraphemes / 5 / minutes) * 10) / 10 : 0;
  const rawWpm =
    minutes > 0 ? Math.round((alignment.totalTypedGraphemes / 5 / minutes) * 10) / 10 : 0;
  const deltaErrors = Math.max(0, alignment.errors - session.lastSampleErrors);

  const sample: IntervalSample = {
    second: currentWholeSecond,
    wpm,
    rawWpm,
    errors: deltaErrors,
    correctGraphemes: alignment.correctGraphemes,
    totalGraphemes: alignment.totalTypedGraphemes,
  };

  return {
    ...session,
    samples: [...session.samples, sample],
    lastSampleSecond: currentWholeSecond,
    lastSampleErrors: alignment.errors,
  };
}

/**
 * Freeze the session and compute definitive final results.
 * Deterministic when a timed test expires during active IME composition:
 * evaluates the last committed/captured input up to the deadline and locks
 * the result against any subsequent events.
 */
export function finalizeSession(
  session: TypingSessionState,
  nowMs: number,
): TypingSessionState {
  if (session.status === 'completed') {
    return session;
  }

  const frozenTimer = freezeTimer(session.timer, nowMs);
  const elapsedMs = getElapsedMs(frozenTimer, nowMs);
  const finalTyped = session.normalizedTyped;

  // Ensure a final sample point exists at the exact end second
  const finalSecond = Math.max(1, Math.round(elapsedMs / 1000));
  const alignment = alignDocument(session.targetWords, finalTyped, {
    isFinal: true,
    isComposing: false,
  });

  const minutes = elapsedMs > 0 ? elapsedMs / 60_000 : 0;
  const finalSample: IntervalSample = {
    second: finalSecond,
    wpm: minutes > 0 ? Math.round((alignment.correctGraphemes / 5 / minutes) * 10) / 10 : 0,
    rawWpm:
      minutes > 0 ? Math.round((alignment.totalTypedGraphemes / 5 / minutes) * 10) / 10 : 0,
    errors: Math.max(0, alignment.errors - session.lastSampleErrors),
    correctGraphemes: alignment.correctGraphemes,
    totalGraphemes: alignment.totalTypedGraphemes,
  };

  const samples =
    session.samples.length === 0 ||
    session.samples[session.samples.length - 1]!.second < finalSecond
      ? [...session.samples, finalSample]
      : [...session.samples.slice(0, -1), finalSample];

  const finalResult = calculateMetrics({
    targetWords: session.targetWords,
    normalizedTyped: finalTyped,
    elapsedMs,
    isFinal: true,
    isComposing: false,
    samples,
  });

  return {
    ...session,
    status: 'completed',
    isComposing: false,
    timer: frozenTimer,
    finalizedTyped: finalTyped,
    samples,
    lastSampleSecond: finalSecond,
    lastSampleErrors: alignment.errors,
    finalResult,
  };
}
