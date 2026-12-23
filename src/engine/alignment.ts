import type {
  GraphemeState,
  RenderedGrapheme,
  RenderedWord,
  WordAlignmentResult,
} from '../types/typing';
import { normalizeNFC, segmentGraphemes } from './unicode';

/**
 * Align two grapheme arrays using Wagner-Fischer dynamic programming
 * (Levenshtein edit distance with operation counts).
 *
 * Guarantees that a single insertion or deletion inside a word does not
 * cascade into false errors for all remaining graphemes in that word.
 */
export function alignGraphemeArrays(
  target: string[],
  typed: string[],
): WordAlignmentResult {
  const m = target.length;
  const n = typed.length;

  // dp[i][j] = minimum edits to transform target[0..i-1] to typed[0..j-1]
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = 0; i <= m; i++) {
    dp[i]![0] = i;
  }
  for (let j = 0; j <= n; j++) {
    dp[0]![j] = j;
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = target[i - 1] === typed[j - 1] ? 0 : 1;
      const del = dp[i - 1]![j]! + 1;
      const ins = dp[i]![j - 1]! + 1;
      const sub = dp[i - 1]![j - 1]! + cost;
      dp[i]![j] = Math.min(del, ins, sub);
    }
  }

  // Backtrack to count exact operations
  let i = m;
  let j = n;
  let correct = 0;
  let substitutions = 0;
  let insertions = 0;
  let deletions = 0;

  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      target[i - 1] === typed[j - 1] &&
      dp[i]![j] === dp[i - 1]![j - 1]
    ) {
      correct++;
      i--;
      j--;
    } else if (
      i > 0 &&
      j > 0 &&
      dp[i]![j] === dp[i - 1]![j - 1]! + 1
    ) {
      substitutions++;
      i--;
      j--;
    } else if (j > 0 && dp[i]![j] === dp[i]![j - 1]! + 1) {
      insertions++;
      j--;
    } else {
      deletions++;
      i--;
    }
  }

  const errors = substitutions + insertions + deletions;
  return {
    correct,
    substitutions,
    insertions,
    deletions,
    errors,
    typedGraphemes: n,
    targetGraphemesEvaluated: m,
  };
}

/**
 * Evaluate an unfinished final word (at test expiration or live snapshot):
 * only evaluates the attempted prefix region of the target word so untouched
 * trailing graphemes in that word are not penalized.
 */
export function alignUnfinishedWord(
  targetWord: string,
  typedWord: string,
): WordAlignmentResult {
  const targetG = segmentGraphemes(targetWord);
  const typedG = segmentGraphemes(typedWord);

  if (typedG.length === 0) {
    return {
      correct: 0,
      substitutions: 0,
      insertions: 0,
      deletions: 0,
      errors: 0,
      typedGraphemes: 0,
      targetGraphemesEvaluated: 0,
    };
  }

  const attemptedLen = Math.min(targetG.length, typedG.length);
  const attemptedTarget = targetG.slice(0, attemptedLen);
  return alignGraphemeArrays(attemptedTarget, typedG);
}

/**
 * Evaluate a completed word (crossed a word boundary or final word submitted).
 */
export function alignCompletedWord(
  targetWord: string,
  typedWord: string,
): WordAlignmentResult {
  const targetG = segmentGraphemes(targetWord);
  const typedG = segmentGraphemes(typedWord);
  return alignGraphemeArrays(targetG, typedG);
}

export interface DocumentAlignmentSummary {
  correctGraphemes: number;
  substitutions: number;
  insertions: number;
  deletions: number;
  errors: number;
  totalTypedGraphemes: number;
  committedWordCount: number;
  activeWordIndex: number;
}

/**
 * Align the entire typed text against the target word list.
 *
 * Word-level alignment guarantees that insertions or deletions inside one word
 * never shift or penalize subsequent words.
 *
 * @param targetWords Target words (NFC normalized)
 * @param normalizedTyped Normalized user input
 * @param options.isFinal Whether the test has completed (freezes evaluation)
 * @param options.isComposing Whether an IME composition is currently active
 */
export function alignDocument(
  targetWords: string[],
  normalizedTyped: string,
  options: { isFinal: boolean; isComposing: boolean },
): DocumentAlignmentSummary {
  if (normalizedTyped.length === 0 || targetWords.length === 0) {
    return {
      correctGraphemes: 0,
      substitutions: 0,
      insertions: 0,
      deletions: 0,
      errors: 0,
      totalTypedGraphemes: 0,
      committedWordCount: 0,
      activeWordIndex: 0,
    };
  }

  const endsWithSpace = normalizedTyped.endsWith(' ');
  const typedTokens = normalizedTyped.split(' ');
  // If input ends with space, the last token is '' and all previous tokens are committed
  const committedCount = endsWithSpace
    ? typedTokens.length - 1
    : Math.max(0, typedTokens.length - 1);

  let correctGraphemes = 0;
  let substitutions = 0;
  let insertions = 0;
  let deletions = 0;
  let totalTypedGraphemes = 0;

  // 1. Score all committed words (crossed word boundary)
  const maxCommitted = Math.min(committedCount, targetWords.length);
  for (let i = 0; i < maxCommitted; i++) {
    const targetWord = targetWords[i]!;
    const typedWord = typedTokens[i] ?? '';
    const res = alignCompletedWord(targetWord, typedWord);
    correctGraphemes += res.correct;
    substitutions += res.substitutions;
    insertions += res.insertions;
    deletions += res.deletions;
    totalTypedGraphemes += res.typedGraphemes;

    // Count the separating space as a correct grapheme if there is a next target word
    // or if this space completed the word boundary.
    if (i < targetWords.length - 1) {
      correctGraphemes += 1;
      totalTypedGraphemes += 1;
    }
  }

  // 2. Handle the active / final word (when not ending with space)
  if (!endsWithSpace && committedCount < targetWords.length) {
    const activeTarget = targetWords[committedCount]!;
    const activeTyped = typedTokens[committedCount] ?? '';

    if (activeTyped.length > 0) {
      if (options.isFinal) {
        // Test completed: if it's the very last target word and user typed at least its length
        // or matched it completely, evaluate as completed; otherwise evaluate attempted region.
        const isLastWord = committedCount === targetWords.length - 1;
        const targetLen = segmentGraphemes(activeTarget).length;
        const typedLen = segmentGraphemes(activeTyped).length;
        const res =
          isLastWord && typedLen >= targetLen
            ? alignCompletedWord(activeTarget, activeTyped)
            : alignUnfinishedWord(activeTarget, activeTyped);

        correctGraphemes += res.correct;
        substitutions += res.substitutions;
        insertions += res.insertions;
        deletions += res.deletions;
        totalTypedGraphemes += res.typedGraphemes;
      } else if (!options.isComposing) {
        // Live (non-final, not actively composing): include provisional progress for
        // responsive live WPM, but only count definite matches and do not penalize
        // untouched characters in the unfinished word.
        const res = alignUnfinishedWord(activeTarget, activeTyped);
        correctGraphemes += res.correct;
        substitutions += res.substitutions;
        insertions += res.insertions;
        deletions += res.deletions;
        totalTypedGraphemes += res.typedGraphemes;
      }
      // Note: When options.isComposing is true during an active test, we deliberately
      // do NOT commit intermediate IME characters into errors or final grapheme counts.
    }
  }

  return {
    correctGraphemes,
    substitutions,
    insertions,
    deletions,
    errors: substitutions + insertions + deletions,
    totalTypedGraphemes,
    committedWordCount: committedCount,
    activeWordIndex: Math.min(committedCount, Math.max(0, targetWords.length - 1)),
  };
}

/**
 * Build grapheme-aware visual representation for rendering the typing canvas.
 */
export function buildRenderedWords(
  targetWords: string[],
  normalizedTyped: string,
  options: { isComposing: boolean; isCompleted: boolean; targetGraphemes?: string[][] },
): { words: RenderedWord[]; activeWordIndex: number; caretGraphemeIndex: number } {
  const endsWithSpace = normalizedTyped.endsWith(' ');
  const typedTokens = normalizedTyped.length === 0 ? [''] : normalizedTyped.split(' ');
  const activeWordIndex = endsWithSpace
    ? typedTokens.length - 1
    : typedTokens.length - 1;

  let caretGraphemeIndex = 0;

  const words: RenderedWord[] = targetWords.map((targetWord, wordIndex) => {
    // Pre-segmented target graphemes avoid re-segmenting the whole text on every keystroke.
    const targetG = options.targetGraphemes?.[wordIndex] ?? segmentGraphemes(targetWord);
    const isCommitted = wordIndex < activeWordIndex;
    const isActive = !options.isCompleted && wordIndex === activeWordIndex;
    const typedWord =
      wordIndex < typedTokens.length ? normalizeNFC(typedTokens[wordIndex] ?? '') : '';
    const typedG = segmentGraphemes(typedWord);

    const isProvisional = isActive && (options.isComposing || typedG.length > 0);
    const graphemes: RenderedGrapheme[] = [];
    let hasError = false;

    if (isCommitted || (options.isCompleted && wordIndex <= activeWordIndex && typedG.length > 0)) {
      // Committed or completed word: compare grapheme by grapheme
      for (let i = 0; i < targetG.length; i++) {
        const tChar = targetG[i]!;
        if (i < typedG.length) {
          const isMatch = typedG[i] === tChar;
          if (!isMatch) hasError = true;
          graphemes.push({
            char: tChar,
            state: isMatch ? 'correct' : 'incorrect',
          });
        } else {
          // Missed character in a committed word
          if (isCommitted) {
            hasError = true;
            graphemes.push({ char: tChar, state: 'incorrect' });
          } else {
            graphemes.push({ char: tChar, state: 'untyped' });
          }
        }
      }
      // Extra characters typed beyond target word length
      if (typedG.length > targetG.length) {
        hasError = true;
        const extraSlice = typedG.slice(targetG.length, targetG.length + 12);
        for (const extraChar of extraSlice) {
          graphemes.push({
            char: extraChar,
            state: 'incorrect',
            isExtra: true,
          });
        }
      }
    } else if (isActive) {
      caretGraphemeIndex = typedG.length;
      for (let i = 0; i < targetG.length; i++) {
        const tChar = targetG[i]!;
        if (i < typedG.length) {
          const isMatch = typedG[i] === tChar;
          let state: GraphemeState;
          if (isMatch) {
            state = 'correct';
          } else if (options.isComposing) {
            // Active IME composition: never flash red for transient intermediate chars
            state = 'provisional';
          } else {
            // Non-composition provisional word (e.g., Telex/VNI via OS IME without composition events):
            // Mark as provisional while still on the active word so transient diacritic edits
            // don't feel jarring, unless clearly past the word length.
            state = 'provisional';
          }
          graphemes.push({ char: tChar, state });
        } else if (i === typedG.length) {
          graphemes.push({ char: tChar, state: 'current' });
        } else {
          graphemes.push({ char: tChar, state: 'untyped' });
        }
      }

      if (typedG.length > targetG.length) {
        const extraSlice = typedG.slice(targetG.length, targetG.length + 12);
        for (const extraChar of extraSlice) {
          graphemes.push({
            char: extraChar,
            state: options.isComposing ? 'provisional' : 'incorrect',
            isExtra: true,
          });
        }
      }
    } else {
      // Future untyped word
      for (const tChar of targetG) {
        graphemes.push({ char: tChar, state: 'untyped' });
      }
    }

    return {
      wordIndex,
      targetWord,
      typedWord,
      isCommitted,
      isActive,
      isProvisional,
      graphemes,
      hasError,
    };
  });

  return {
    words,
    activeWordIndex: Math.min(activeWordIndex, Math.max(0, targetWords.length - 1)),
    caretGraphemeIndex,
  };
}

/**
 * Distinct target words the user finished with an error (committed words, plus the final
 * word when it was typed to full length). Untouched future words are never included.
 */
export function collectMistypedWords(
  targetWords: string[],
  normalizedTyped: string,
  max = 30,
): string[] {
  if (normalizedTyped.length === 0) return [];
  const endsWithSpace = normalizedTyped.endsWith(' ');
  const tokens = normalizedTyped.split(' ');
  const committed = endsWithSpace ? tokens.length - 1 : tokens.length - 1;
  const seen = new Set<string>();
  const out: string[] = [];

  const consider = (i: number) => {
    const target = targetWords[i];
    if (target === undefined || seen.has(target)) return;
    if ((tokens[i] ?? '') !== target) {
      seen.add(target);
      out.push(target);
    }
  };

  for (let i = 0; i < Math.min(committed, targetWords.length); i++) {
    consider(i);
  }
  if (!endsWithSpace && committed < targetWords.length) {
    const last = tokens[committed] ?? '';
    const target = targetWords[committed] ?? '';
    if (segmentGraphemes(last).length >= segmentGraphemes(target).length) {
      consider(committed);
    }
  }
  return out.slice(0, max);
}
