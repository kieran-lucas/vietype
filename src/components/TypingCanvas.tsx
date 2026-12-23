import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  CaretStyleOption,
  FontSizeOption,
  RenderedWord,
  TestStatus,
  TextDensityOption,
} from '../types/typing';

interface WordViewProps {
  word: RenderedWord;
  composing: boolean;
}

function stateSignature(w: RenderedWord): string {
  let sig = w.isCommitted && w.hasError ? 'E' : '';
  for (const g of w.graphemes) {
    sig += g.state[0]! + g.state[1]! + (g.isExtra ? g.char : '');
  }
  return sig;
}

/**
 * One rendered word. Memoized so that a keystroke only re-renders the active word
 * (plus the word that was just committed) instead of every word on the page.
 */
const WordView = memo(
  function WordView({ word, composing }: WordViewProps) {
    return (
      <span
        data-w={word.wordIndex}
        className={`t-word${word.isCommitted && word.hasError ? ' committed-error' : ''}${
          word.isActive && composing ? ' provisional-active' : ''
        }`}
      >
        {word.graphemes.map((g, i) => (
          <span key={i} className={`t-char ${g.state}`}>
            {g.char}
          </span>
        ))}
      </span>
    );
  },
  (a, b) =>
    a.composing === b.composing &&
    a.word.wordIndex === b.word.wordIndex &&
    a.word.targetWord === b.word.targetWord &&
    stateSignature(a.word) === stateSignature(b.word),
);

interface TypingCanvasProps {
  words: RenderedWord[];
  activeWordIndex: number;
  caretGraphemeIndex: number;
  status: TestStatus;
  isFocused: boolean;
  isComposing: boolean;
  caretStyle: CaretStyleOption;
  fontSize: FontSizeOption;
  textDensity: TextDensityOption;
  reducedMotion: boolean;
}

export function TypingCanvas({
  words,
  activeWordIndex,
  caretGraphemeIndex,
  status,
  isFocused,
  isComposing,
  caretStyle,
  fontSize,
  textDensity,
  reducedMotion,
}: TypingCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const wordsRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLDivElement | null>(null);
  const [layoutVersion, setLayoutVersion] = useState(0);

  // Re-measure caret/scroll when the container width changes (window resize, sidebar...).
  useEffect(() => {
    const el = wordsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setLayoutVersion((v) => v + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smooth caret: positioned from the measured character box, animated with transform.
  useLayoutEffect(() => {
    const container = wordsRef.current;
    const caret = caretRef.current;
    if (!container || !caret) return;
    const wordEl = container.querySelector<HTMLElement>(`[data-w="${activeWordIndex}"]`);
    if (!wordEl) return;

    const chars = wordEl.children;
    const charEl = chars[caretGraphemeIndex] as HTMLElement | undefined;
    const emWidth = parseFloat(getComputedStyle(container).fontSize) * 0.5 || 12;
    let left: number;
    let width: number;
    if (charEl) {
      left = wordEl.offsetLeft + charEl.offsetLeft;
      width = charEl.offsetWidth || emWidth;
    } else {
      left = wordEl.offsetLeft + wordEl.offsetWidth;
      width = emWidth;
    }
    caret.style.transform = `translate(${left}px, ${wordEl.offsetTop}px)`;
    caret.style.width = `${width}px`;
    caret.style.height = `${wordEl.offsetHeight}px`;
  }, [words, activeWordIndex, caretGraphemeIndex, fontSize, textDensity, caretStyle, layoutVersion]);

  // Keep the active row on the 2nd visible line, snapping by whole rows.
  useEffect(() => {
    const viewport = viewportRef.current;
    const container = wordsRef.current;
    if (!viewport || !container) return;
    const activeEl = container.querySelector<HTMLElement>(`[data-w="${activeWordIndex}"]`);
    const firstEl = container.querySelector<HTMLElement>('[data-w="0"]');
    if (!activeEl || !firstEl) return;

    const gap = parseFloat(getComputedStyle(container).rowGap) || 0;
    const pitch = activeEl.offsetHeight + gap;
    const rowOffset = activeEl.offsetTop - firstEl.offsetTop;
    const targetTop = Math.max(0, rowOffset - pitch);

    if (Math.abs(viewport.scrollTop - targetTop) > 1) {
      if (typeof viewport.scrollTo === 'function') {
        viewport.scrollTo({ top: targetTop, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        viewport.scrollTop = targetTop;
      }
    }
  }, [activeWordIndex, reducedMotion, fontSize, textDensity, layoutVersion]);

  const showCaret = isFocused && status !== 'completed';
  // Only blur when the user leaves the input mid-test; idle text stays readable.
  const showOverlay = !isFocused && status === 'running';

  return (
    <div
      ref={viewportRef}
      className={`typing-viewport size-${fontSize} density-${textDensity}${
        showOverlay ? ' is-blurred' : ''
      }`}
      aria-hidden="true"
    >
      <div ref={wordsRef} className="typing-words">
        <div
          ref={caretRef}
          className={`smooth-caret style-${caretStyle}${status === 'idle' ? ' blink' : ''}${
            showCaret ? '' : ' hidden'
          }`}
        />
        {words.map((word) => (
          <WordView
            key={word.wordIndex}
            word={word}
            composing={word.isActive && isComposing}
          />
        ))}
      </div>
      {showOverlay && (
        <div className="focus-overlay">Nhấp vào đây hoặc nhấn phím bất kỳ để tiếp tục</div>
      )}
    </div>
  );
}
