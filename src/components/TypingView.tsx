import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
} from 'react';
import { formatNumberVi } from '../analytics/analytics';
import { playKeystrokeSound } from '../audio/sound';
import { generateTestContent, buildPracticeText, listPassagesByFilter } from '../content/generator';
import { generateSeed } from '../content/prng';
import { DIFFICULTY_LABELS, TOPIC_LABELS } from '../content/words';
import { buildRenderedWords, collectMistypedWords } from '../engine/alignment';
import { normalizeTypedInput, segmentGraphemes } from '../engine/unicode';
import { buildComparabilityKey, calculateMetrics } from '../engine/scoring';
import {
  createSession,
  handleCompositionEnd,
  handleCompositionStart,
  handleCompositionUpdate,
  handleInputChange,
  handleTimerTick,
  type TypingSessionState,
} from '../engine/session';
import {
  getElapsedMs,
  getRemainingMs,
  validateCustomDuration,
  validateCustomText,
  validateCustomWordCount,
} from '../engine/testStateMachine';
import type {
  ContentOptions,
  Difficulty,
  TestMode,
  TestRecord,
  Topic,
  UserSettings,
} from '../types/typing';
import { loadTestConfig, saveTestConfig } from '../storage/persistence';
import { ResultsView } from './ResultsView';
import { TypingCanvas } from './TypingCanvas';

const TIME_PRESETS = [15, 30, 60, 120];
const WORD_PRESETS = [10, 25, 50, 100];

export interface PracticeRequest {
  id: number;
  words: string[];
}

interface TypingViewProps {
  settings: UserSettings;
  history: TestRecord[];
  onCompleteTest: (record: TestRecord) => TestRecord;
  onNavigateHistory: () => void;
  practiceRequest?: PracticeRequest | null;
}

export function TypingView({
  settings,
  history,
  onCompleteTest,
  onNavigateHistory,
  practiceRequest,
}: TypingViewProps) {
  const [initialConfig] = useState(() => loadTestConfig());
  const [mode, setMode] = useState<TestMode>(settings.defaultMode);
  const [durationSeconds, setDurationSeconds] = useState<number>(
    () => initialConfig.durationSeconds,
  );
  const [customDurationInput, setCustomDurationInput] = useState<string>('');
  const [wordCount, setWordCount] = useState<number>(() => initialConfig.wordCount);
  const [customWordInput, setCustomWordInput] = useState<string>('');
  const [difficulty, setDifficulty] = useState<Difficulty>(settings.defaultDifficulty);
  const [topic, setTopic] = useState<Topic | 'all'>(() => initialConfig.topic);
  const [selectedPassageId, setSelectedPassageId] = useState<string>('');
  const [options, setOptions] = useState<ContentOptions>(() => initialConfig.options);

  // Custom text state (strictly separated from typing input)
  const [customDraft, setCustomDraft] = useState<string>(
    'Tiếng Việt giàu thanh điệu và sắc thái biểu cảm. Luyện tập gõ đều đặn giúp tăng tốc độ và độ chính xác mỗi ngày.',
  );
  const [customError, setCustomError] = useState<string | null>(null);
  const [customAppliedText, setCustomAppliedText] = useState<string>(
    'Tiếng Việt giàu thanh điệu và sắc thái biểu cảm. Luyện tập gõ đều đặn giúp tăng tốc độ và độ chính xác mỗi ngày.',
  );

  const [seed, setSeed] = useState<number>(() => generateSeed());
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [completedRecord, setCompletedRecord] = useState<TestRecord | null>(null);
  const [clockNow, setClockNow] = useState<number>(() => performance.now());

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const completedIdRef = useRef<string | null>(null);
  const rawLengthRef = useRef<number>(0);

  useEffect(() => {
    saveTestConfig({ durationSeconds, wordCount, topic, options });
  }, [durationSeconds, wordCount, topic, options]);

  const availablePassages = useMemo(
    () => listPassagesByFilter(difficulty, topic),
    [difficulty, topic],
  );

  const generatedContent = useMemo(
    () =>
      generateTestContent({
        mode,
        difficulty,
        topic,
        wordCount,
        durationSeconds,
        options,
        passageId: selectedPassageId || undefined,
        customText: customAppliedText,
        seed,
      }),
    [
      mode,
      difficulty,
      topic,
      wordCount,
      durationSeconds,
      options,
      selectedPassageId,
      customAppliedText,
      seed,
    ],
  );

  const [session, setSession] = useState<TypingSessionState>(() =>
    createSession({
      mode,
      targetText: generatedContent.text,
      durationSeconds,
    }),
  );

  // Reset session whenever generated content or mode/duration changes
  useEffect(() => {
    completedIdRef.current = null;
    setCompletedRecord(null);
    setSession(
      createSession({
        mode,
        targetText: generatedContent.text,
        durationSeconds,
      }),
    );
  }, [mode, generatedContent.text, durationSeconds]);

  // Persist completed test record exactly once upon transition to 'completed'
  useEffect(() => {
    if (session.status !== 'completed' || !session.finalResult) {
      return;
    }
    const completionSignature = `${session.timer.startTimeMs}-${session.timer.endTimeMs}-${generatedContent.seed}`;
    if (completedIdRef.current === completionSignature) {
      return;
    }
    completedIdRef.current = completionSignature;

    const r = session.finalResult;
    const comparabilityKey = buildComparabilityKey({
      mode,
      difficulty,
      durationSetting: mode === 'time' ? durationSeconds : undefined,
      wordCountSetting: mode === 'words' ? wordCount : undefined,
      passageId: mode === 'paragraph' ? generatedContent.passageId : undefined,
      options,
    });

    const newRecord: TestRecord = {
      id: `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      completedAt: new Date().toISOString(),
      mode,
      difficulty,
      durationSetting: mode === 'time' ? durationSeconds : undefined,
      wordCountSetting: mode === 'words' ? wordCount : undefined,
      passageId: generatedContent.passageId,
      passageTitle: generatedContent.passageTitle,
      topic: generatedContent.topic,
      options: { ...options },
      seed: generatedContent.seed,
      wpm: r.wpm,
      rawWpm: r.rawWpm,
      cpm: r.cpm,
      accuracy: r.accuracy,
      consistency: r.consistency,
      errorCount: r.errorCount,
      correctGraphemes: r.correctGraphemes,
      incorrectGraphemes: r.incorrectGraphemes,
      totalTypedGraphemes: r.totalTypedGraphemes,
      elapsedMs: r.elapsedMs,
      samples: session.samples,
      mistypedWords: collectMistypedWords(
        session.targetWords,
        session.finalizedTyped ?? session.normalizedTyped,
      ),
      comparabilityKey,
      isPersonalBest: false,
    };

    const saved = onCompleteTest(newRecord);
    setCompletedRecord(saved);
  }, [
    session.status,
    session.finalResult,
    session.timer.startTimeMs,
    session.timer.endTimeMs,
    session.samples,
    mode,
    difficulty,
    durationSeconds,
    wordCount,
    options,
    generatedContent.passageId,
    generatedContent.passageTitle,
    generatedContent.topic,
    generatedContent.seed,
    onCompleteTest,
  ]);

  // Monotonic timer loop: 100ms ticks are enough for the UI (elapsed time is always
  // derived from performance.now(), so throttled tabs cannot drift the result).
  useEffect(() => {
    if (session.status !== 'running') {
      return;
    }
    const tick = () => {
      const now = performance.now();
      setClockNow(now);
      setSession((prev) => handleTimerTick(prev, now));
    };
    const intervalId = window.setInterval(tick, 100);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [session.status]);

  const focusTypingInput = useCallback(() => {
    textareaRef.current?.focus();
  }, []);

  const handleRestartSame = useCallback(() => {
    completedIdRef.current = null;
    setCompletedRecord(null);
    setSession(
      createSession({
        mode,
        targetText: generatedContent.text,
        durationSeconds,
      }),
    );
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }, [mode, generatedContent.text, durationSeconds]);

  const handleNewTest = useCallback(() => {
    completedIdRef.current = null;
    setCompletedRecord(null);
    const nextSeed = generateSeed();
    const nextPassageId = mode === 'paragraph' ? '' : selectedPassageId;
    if (mode === 'paragraph') {
      setSelectedPassageId('');
    }
    setSeed(nextSeed);
    const nextContent = generateTestContent({
      mode,
      difficulty,
      topic,
      wordCount,
      durationSeconds,
      options,
      passageId: nextPassageId || undefined,
      customText: customAppliedText,
      seed: nextSeed,
    });
    setSession(
      createSession({
        mode,
        targetText: nextContent.text,
        durationSeconds,
      }),
    );
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }, [
    mode,
    difficulty,
    topic,
    wordCount,
    durationSeconds,
    options,
    selectedPassageId,
    customAppliedText,
  ]);

  // Global keyboard shortcuts: Tab (outside custom editor/modal), Esc, or Alt+R to restart
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showHelpModal) {
        if (e.key === 'Escape') {
          setShowHelpModal(false);
        }
        return;
      }
      if (e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        handleRestartSame();
        return;
      }
      // Type-to-focus: start typing anywhere without clicking the text area first.
      if (
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        document.activeElement === document.body
      ) {
        textareaRef.current?.focus();
      }
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const target = e.target as HTMLElement | null;
        // Tab resets only from the typing context; elsewhere it keeps normal keyboard
        // navigation (Shift+Tab leaves the typing area).
        const isTypingContext =
          target === textareaRef.current || target === document.body;
        if (isTypingContext) {
          e.preventDefault();
          handleRestartSame();
          return;
        }
      }
      if (e.key === 'Escape' && (session.status === 'running' || completedRecord)) {
        e.preventDefault();
        handleRestartSame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRestartSame, session.status, completedRecord, showHelpModal]);

  // Real textarea input + IME composition handlers
  const onCompositionStart = useCallback((_e: CompositionEvent<HTMLTextAreaElement>) => {
    const now = performance.now();
    setClockNow(now);
    setSession((prev) => handleCompositionStart(prev, now));
  }, []);

  const onCompositionUpdate = useCallback((_e: CompositionEvent<HTMLTextAreaElement>) => {
    const now = performance.now();
    setClockNow(now);
    setSession((prev) => handleCompositionUpdate(prev, now));
  }, []);

  const onCompositionEnd = useCallback((e: CompositionEvent<HTMLTextAreaElement>) => {
    const now = performance.now();
    const val = e.currentTarget.value;
    setClockNow(now);
    setSession((prev) => handleCompositionEnd(prev, val, now));
  }, []);

  const onTextareaChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const now = performance.now();
      const val = e.target.value;
      const nativeComposing =
        (e.nativeEvent as InputEvent & { isComposing?: boolean }).isComposing ?? false;
      setClockNow(now);
      // Side effects stay outside the state updater (updaters may run twice in StrictMode).
      if (settings.soundEnabled && val.length > rawLengthRef.current) {
        let committedError = false;
        if (val.endsWith(' ') && !nativeComposing) {
          const normalized = normalizeTypedInput(val);
          const tokens = normalized.split(' ');
          const committedIdx = tokens.length - 2;
          if (committedIdx >= 0 && committedIdx < session.targetWords.length) {
            committedError = tokens[committedIdx] !== session.targetWords[committedIdx];
          }
        }
        playKeystrokeSound(settings.soundVolume, committedError);
      }
      rawLengthRef.current = val.length;
      setSession((prev) =>
        handleInputChange(prev, val, now, prev.isComposing || nativeComposing),
      );
    },
    [settings.soundEnabled, settings.soundVolume, session.targetWords],
  );

  useEffect(() => {
    rawLengthRef.current = session.rawTyped.length;
  }, [session.rawTyped]);

  const targetGraphemes = useMemo(
    () => session.targetWords.map((w) => segmentGraphemes(w)),
    [session.targetWords],
  );

  // Render grapheme-aware word states
  const rendered = useMemo(
    () =>
      buildRenderedWords(session.targetWords, session.normalizedTyped, {
        isComposing: session.isComposing,
        isCompleted: session.status === 'completed',
        targetGraphemes,
      }),
    [
      session.targetWords,
      session.normalizedTyped,
      session.isComposing,
      session.status,
      targetGraphemes,
    ],
  );

  // Live metrics calculation
  const liveMetrics = useMemo(() => {
    if (session.status === 'completed' && session.finalResult) {
      return session.finalResult;
    }
    const elapsedMs = getElapsedMs(session.timer, clockNow);
    return calculateMetrics({
      targetWords: session.targetWords,
      normalizedTyped: session.normalizedTyped,
      elapsedMs,
      isFinal: false,
      isComposing: session.isComposing,
      samples: session.samples,
      // Avoid misleading WPM spikes during the first second of a test.
      minElapsedMs: 1500,
    });
  }, [session, clockNow]);

  const remainingMs = getRemainingMs(session.timer, clockNow);
  const displaySeconds =
    mode === 'time'
      ? Math.ceil((remainingMs ?? durationSeconds * 1000) / 1000)
      : Math.floor(getElapsedMs(session.timer, clockNow) / 1000);
  const progress =
    session.status === 'idle'
      ? 0
      : mode === 'time'
        ? Math.min(1, getElapsedMs(session.timer, clockNow) / (durationSeconds * 1000))
        : session.targetWords.length > 0
          ? Math.min(1, rendered.activeWordIndex / session.targetWords.length)
          : 0;

  // Practice drill built from mistyped words (from results or the statistics page).
  const startPractice = useCallback(
    (words: string[]) => {
      const text = buildPracticeText(words, generateSeed());
      if (!text) return;
      completedIdRef.current = null;
      setCompletedRecord(null);
      setCustomDraft(text);
      setCustomAppliedText(text);
      setCustomError(null);
      setMode('custom');
      setSeed(generateSeed());
      setSession(
        createSession({
          mode: 'custom',
          targetText: text,
          durationSeconds,
        }),
      );
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    },
    [durationSeconds],
  );

  const lastPracticeIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (practiceRequest && practiceRequest.id !== lastPracticeIdRef.current) {
      lastPracticeIdRef.current = practiceRequest.id;
      startPractice(practiceRequest.words);
    }
  }, [practiceRequest, startPractice]);

  const handleApplyCustomDuration = () => {
    const num = Number(customDurationInput);
    const res = validateCustomDuration(num);
    if (res.valid) {
      setDurationSeconds(res.value);
      setCustomDurationInput('');
    }
  };

  const handleApplyCustomWordCount = () => {
    const num = Number(customWordInput);
    const res = validateCustomWordCount(num);
    if (res.valid) {
      setWordCount(res.value);
      setCustomWordInput('');
    }
  };

  const handleApplyCustomText = () => {
    const check = validateCustomText(customDraft);
    if (!check.valid) {
      setCustomError(check.error ?? 'Văn bản không hợp lệ.');
      return;
    }
    setCustomError(null);
    setCustomAppliedText(check.normalizedText);
    setSeed(generateSeed());
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  if (completedRecord) {
    return (
      <ResultsView
        record={completedRecord}
        allRecords={history}
        onRetrySame={handleRestartSame}
        onNewTest={handleNewTest}
        onViewHistory={onNavigateHistory}
        onPracticeWords={startPractice}
      />
    );
  }

  return (
    <section aria-label="Không gian kiểm tra tốc độ gõ">
      {/* Control Bar */}
      <div
        className={`control-bar${session.status === 'running' ? ' dimmed' : ''}`}
        role="toolbar"
        aria-label="Tùy chỉnh bài kiểm tra"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) {
            window.setTimeout(() => textareaRef.current?.focus(), 0);
          }
        }}
      >
        {/* Mode Selector */}
        <div className="control-group" role="group" aria-label="Chế độ kiểm tra">
          {(
            [
              ['time', 'Thời gian'],
              ['words', 'Số từ'],
              ['paragraph', 'Đoạn văn'],
              ['custom', 'Tự nhập'],
            ] as Array<[TestMode, string]>
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className="seg-btn"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="control-divider" aria-hidden="true" />

        {/* Mode-specific selector */}
        {mode === 'time' && (
          <div className="control-group" role="group" aria-label="Thời lượng">
            {TIME_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                className="seg-btn tabular"
                aria-pressed={durationSeconds === sec}
                onClick={() => setDurationSeconds(sec)}
              >
                {sec}s
              </button>
            ))}
            <input
              type="number"
              className="inline-input"
              placeholder="Khác"
              min={5}
              max={600}
              aria-label="Thời lượng tùy chỉnh (giây)"
              value={customDurationInput}
              onChange={(e) => setCustomDurationInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyCustomDuration();
              }}
              onBlur={() => {
                if (customDurationInput.trim()) handleApplyCustomDuration();
              }}
            />
          </div>
        )}

        {mode === 'words' && (
          <div className="control-group" role="group" aria-label="Số từ">
            {WORD_PRESETS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                className="seg-btn tabular"
                aria-pressed={wordCount === cnt}
                onClick={() => setWordCount(cnt)}
              >
                {cnt} từ
              </button>
            ))}
            <input
              type="number"
              className="inline-input"
              placeholder="Khác"
              min={5}
              max={300}
              aria-label="Số từ tùy chỉnh"
              value={customWordInput}
              onChange={(e) => setCustomWordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyCustomWordCount();
              }}
              onBlur={() => {
                if (customWordInput.trim()) handleApplyCustomWordCount();
              }}
            />
          </div>
        )}

        {mode === 'paragraph' && (
          <div className="control-group" role="group" aria-label="Chọn đoạn văn">
            <select
              className="select-input"
              aria-label="Chủ đề đoạn văn"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value as Topic | 'all');
                setSelectedPassageId('');
              }}
            >
              <option value="all">Mọi chủ đề</option>
              {(Object.keys(TOPIC_LABELS) as Topic[]).map((t) => (
                <option key={t} value={t}>
                  {TOPIC_LABELS[t]}
                </option>
              ))}
            </select>

            <select
              className="select-input"
              aria-label="Đoạn văn cụ thể"
              value={selectedPassageId}
              onChange={(e) => setSelectedPassageId(e.target.value)}
            >
              <option value="">Ngẫu nhiên ({availablePassages.length} bài)</option>
              {availablePassages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode !== 'custom' && (
          <>
            <span className="control-divider" aria-hidden="true" />
            {/* Difficulty */}
            <div className="control-group" role="group" aria-label="Độ khó">
              {(['de', 'vua', 'kho'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className="seg-btn"
                  aria-pressed={difficulty === d}
                  onClick={() => {
                    setDifficulty(d);
                    setSelectedPassageId('');
                  }}
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>

            <span className="control-divider" aria-hidden="true" />

            {/* Content Options */}
            <div className="control-group" role="group" aria-label="Tùy chọn nội dung">
              <button
                type="button"
                className="seg-btn"
                aria-pressed={options.punctuation}
                onClick={() =>
                  setOptions((o) => ({ ...o, punctuation: !o.punctuation }))
                }
              >
                Dấu câu
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={options.uppercase}
                onClick={() => setOptions((o) => ({ ...o, uppercase: !o.uppercase }))}
              >
                Chữ hoa
              </button>
              <button
                type="button"
                className="seg-btn"
                aria-pressed={options.numbers}
                onClick={() => setOptions((o) => ({ ...o, numbers: !o.numbers }))}
              >
                Chữ số
              </button>
            </div>
          </>
        )}
      </div>

      {/* Custom Text Editor (strictly separated from typing input) */}
      {mode === 'custom' && (
        <div className="custom-editor-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <label htmlFor="custom-text-editor" className="eyebrow">
              Trình soạn thảo văn bản tự nhập (Tối thiểu 3 từ, tối đa 3.000 ký tự)
            </label>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleApplyCustomText}
            >
              Áp dụng văn bản
            </button>
          </div>
          <textarea
            id="custom-text-editor"
            className="custom-textarea"
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            placeholder="Dán hoặc nhập đoạn văn bản tiếng Việt của bạn tại đây..."
          />
          {customError && (
            <div
              role="alert"
              style={{ marginTop: 8, fontSize: 13, color: 'var(--error)' }}
            >
              {customError}
            </div>
          )}
        </div>
      )}

      {/* Live Metrics Strip (Static semantics, no noisy aria-live spam) */}
      <div className="live-metrics-strip" aria-label="Chỉ số hiệu suất trực tiếp">
        <div className="live-metric-cell">
          <span className="live-metric-label">WPM</span>
          <span className="live-metric-value accent tabular">
            {formatNumberVi(liveMetrics.wpm)}
          </span>
          <span className="live-metric-sub">
            Raw: {formatNumberVi(liveMetrics.rawWpm)}
          </span>
        </div>

        <div className="live-metric-cell">
          <span className="live-metric-label">Chính xác</span>
          <span className="live-metric-value tabular">
            {formatNumberVi(liveMetrics.accuracy)}%
          </span>
          <span className="live-metric-sub">CPM: {liveMetrics.cpm}</span>
        </div>

        <div className="live-metric-cell">
          <span className="live-metric-label">Lỗi</span>
          <span
            className="live-metric-value tabular"
            style={{
              color: liveMetrics.errorCount > 0 ? 'var(--error)' : 'var(--text-primary)',
            }}
          >
            {liveMetrics.errorCount}
          </span>
          <span className="live-metric-sub">Đã chốt theo từ</span>
        </div>

        <div className="live-metric-cell">
          <span className="live-metric-label">
            {mode === 'time' ? 'Còn lại' : 'Thời gian'}
          </span>
          <span className="live-metric-value tabular">{displaySeconds}s</span>
          <span className="live-metric-sub">
            {session.status === 'idle' ? 'Chờ gõ phím đầu' : 'Đang đo'}
          </span>
        </div>

        <div className="live-metric-cell">
          <span className="live-metric-label">{mode === 'time' ? 'Số từ' : 'Tiến độ'}</span>
          <span className="live-metric-value tabular">
            {mode === 'time'
              ? rendered.activeWordIndex
              : `${rendered.activeWordIndex}/${session.targetWords.length}`}
          </span>
          <span className="live-metric-sub">
            {generatedContent.passageTitle ??
              (mode === 'time' ? 'Từ đã hoàn thành' : 'Từ đã qua')}
          </span>
        </div>
      </div>

      {/* Main Typing Canvas */}
      <div
        className={`typing-stage${isFocused ? ' focused' : ''}${
          session.isComposing ? ' composing' : ''
        }`}
        onClick={focusTypingInput}
      >
        <div className="stage-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
        <textarea
          ref={textareaRef}
          className="ime-source-input"
          aria-label="Ô nhập văn bản kiểm tra tốc độ gõ tiếng Việt"
          value={session.rawTyped}
          onChange={onTextareaChange}
          onCompositionStart={onCompositionStart}
          onCompositionUpdate={onCompositionUpdate}
          onCompositionEnd={onCompositionEnd}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-testid="typing-input"
          autoFocus
        />

        <TypingCanvas
          words={rendered.words}
          activeWordIndex={rendered.activeWordIndex}
          caretGraphemeIndex={rendered.caretGraphemeIndex}
          status={session.status}
          isFocused={isFocused}
          isComposing={session.isComposing}
          caretStyle={settings.caretStyle}
          fontSize={settings.fontSize}
          textDensity={settings.textDensity}
          reducedMotion={settings.reducedMotion}
        />

        <div className="stage-toolbar">
          <div className="ime-status-pill">
            <span
              className={`ime-dot${isFocused ? ' active' : ''}`}
              aria-hidden="true"
            />
            <span>
              {!isFocused
                ? 'Đang tạm dừng nhập'
                : session.isComposing
                  ? 'Đang tổ hợp dấu tiếng Việt (IME)...'
                  : 'Hỗ trợ trực tiếp bộ gõ hệ điều hành (Telex / VNI)'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <kbd className="kbd">Tab</kbd> hoặc <kbd className="kbd">Esc</kbd> để làm lại
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleRestartSame();
              }}
            >
              Làm lại
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleNewTest();
              }}
            >
              Đổi đề
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={(e) => {
                e.stopPropagation();
                setShowHelpModal(true);
              }}
            >
              Cách tính điểm
            </button>
          </div>
        </div>
      </div>

      {/* Scoring Definitions Help Modal */}
      {showHelpModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scoring-help-title"
          onClick={() => setShowHelpModal(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h2 id="scoring-help-title" style={{ margin: 0, fontSize: 18 }}>
                Quy chuẩn tính điểm & bộ gõ tiếng Việt
              </h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowHelpModal(false)}
              >
                Đóng
              </button>
            </div>

            <div style={{ fontSize: 14, display: 'grid', gap: 12, color: 'var(--text-secondary)' }}>
              <p style={{ margin: 0 }}>
                Mọi văn bản được chuẩn hóa về <strong>Unicode NFC</strong> và tách theo cụm ký tự hiển thị (grapheme) qua <code>Intl.Segmenter</code>, đảm bảo mỗi ký tự tiếng Việt có dấu được tính đúng 1 đơn vị.
              </p>
              <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
                <li>
                  <strong>WPM</strong> = C / 5 / T (với C là số cụm ký tự khớp chính xác, T là thời gian thực tế tính bằng phút).
                </li>
                <li>
                  <strong>Raw WPM</strong> = R / 5 / T (với R là tổng số cụm ký tự trong văn bản cuối cùng đã gõ — không phải số lần nhấn phím vật lý).
                </li>
                <li>
                  <strong>CPM</strong> = C / T (số cụm ký tự đúng mỗi phút).
                </li>
                <li>
                  <strong>Độ chính xác</strong> = C / (C + E) × 100%, với E là tổng số lỗi thay thế, thừa và thiếu trong vùng văn bản đã thực hiện.
                </li>
                <li>
                  <strong>Độ ổn định</strong> = kẹp trong [0, 100]% theo công thức (1 − hệ số biến thiên CV) của tốc độ từng giây (yêu cầu tối thiểu 3 giây dữ liệu).
                </li>
              </ul>
              <p style={{ margin: 0 }}>
                <strong>Bộ gõ tiếng Việt (Telex / VNI):</strong> Từ đang gõ được xem là trạng thái tạm thời để các bộ gõ hệ điều hành tự do ghép hoặc đổi dấu mà không bị tính lỗi oan. Điểm và lỗi của từ được chốt chính xác khi bạn sang từ mới hoặc kết thúc bài.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
