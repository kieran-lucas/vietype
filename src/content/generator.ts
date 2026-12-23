import type { ContentOptions, Difficulty, TestMode, Topic } from '../types/typing';
import { normalizeTargetText } from '../engine/unicode';
import { VIETNAMESE_PASSAGES, type PassageEntry } from './passages';
import { createSeededRandom, generateSeed } from './prng';
import { VIETNAMESE_SENTENCES } from './sentences';
import { VIETNAMESE_WORDS } from './words';

export interface GeneratedTestContent {
  text: string;
  words: string[];
  seed: number;
  passageId?: string;
  passageTitle?: string;
  topic?: Topic | 'all';
}

const PUNCTUATION_MARKS = [',', '.', ';', '?', '!'];
const SAMPLE_NUMBERS = ['10', '24', '35', '48', '60', '75', '99', '120', '2025', '2026', '500', '15'];

function capitalizeFirst(word: string): string {
  if (!word) return word;
  const first = word.slice(0, 1).toLocaleUpperCase('vi-VN');
  return first + word.slice(1);
}

function stripPunctuationAndCase(text: string, options: ContentOptions): string {
  let out = normalizeTargetText(text);
  if (!options.punctuation) {
    out = out.replace(/[.,;:!?""''()—–-]/g, '');
  }
  if (!options.uppercase) {
    out = out.toLocaleLowerCase('vi-VN');
  }
  return out.replace(/ {2,}/g, ' ').trim();
}

/**
 * Deterministic Vietnamese content generator supporting seeded randomness.
 */
export function generateTestContent(params: {
  mode: TestMode;
  difficulty: Difficulty;
  topic: Topic | 'all';
  wordCount: number;
  durationSeconds: number;
  options: ContentOptions;
  passageId?: string;
  customText?: string;
  seed?: number;
}): GeneratedTestContent {
  const seed = params.seed ?? generateSeed();
  const rng = createSeededRandom(seed);

  if (params.mode === 'custom') {
    const clean = normalizeTargetText(params.customText ?? '');
    return {
      text: clean,
      words: clean.length > 0 ? clean.split(' ') : [],
      seed,
    };
  }

  if (params.mode === 'paragraph') {
    const passage = selectPassage(params.difficulty, params.topic, params.passageId, rng);
    const processed = applyParagraphOptions(passage.text, params.options, rng);
    return {
      text: processed,
      words: processed.split(' ').filter(Boolean),
      seed,
      passageId: passage.id,
      passageTitle: passage.title,
      topic: passage.topic,
    };
  }

  // Time mode or Word Count mode
  // For Time mode, generate plenty of natural words so fast typists (120+ WPM) never run out
  const targetTokenCount =
    params.mode === 'words'
      ? Math.max(5, params.wordCount)
      : Math.max(80, Math.ceil((params.durationSeconds / 60) * 160) + 40);

  // Blend curated natural sentences and curated words depending on options
  // When punctuation or uppercase is enabled, sentence-based assembly sounds much more natural!
  const useSentencePool =
    params.options.punctuation || params.difficulty === 'kho';

  let tokens: string[];
  if (useSentencePool) {
    tokens = buildFromSentences(
      targetTokenCount,
      params.difficulty,
      params.topic,
      params.options,
      rng,
    );
  } else {
    tokens = buildFromWords(
      targetTokenCount,
      params.difficulty,
      params.topic,
      params.options,
      rng,
    );
  }

  const finalWords = tokens.slice(0, targetTokenCount);
  const text = finalWords.join(' ');
  return {
    text,
    words: finalWords,
    seed,
    topic: params.topic,
  };
}

function selectPassage(
  difficulty: Difficulty,
  topic: Topic | 'all',
  passageId: string | undefined,
  rng: () => number,
): PassageEntry {
  if (passageId) {
    const exact = VIETNAMESE_PASSAGES.find((p) => p.id === passageId);
    if (exact) return exact;
  }

  let pool = VIETNAMESE_PASSAGES.filter((p) => {
    const matchDiff = p.difficulty === difficulty;
    const matchTopic = topic === 'all' || p.topic === topic;
    return matchDiff && matchTopic;
  });

  if (pool.length === 0) {
    pool = VIETNAMESE_PASSAGES.filter((p) => p.difficulty === difficulty);
  }
  if (pool.length === 0) {
    pool = VIETNAMESE_PASSAGES;
  }

  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? VIETNAMESE_PASSAGES[0]!;
}

function applyParagraphOptions(
  rawText: string,
  options: ContentOptions,
  rng: () => number,
): string {
  const base = stripPunctuationAndCase(rawText, options);
  if (!options.numbers) {
    return base;
  }
  const words = base.split(' ');
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    out.push(words[i]!);
    if (i > 4 && i % 14 === 0 && rng() < 0.7) {
      out.push(SAMPLE_NUMBERS[Math.floor(rng() * SAMPLE_NUMBERS.length)]!);
    }
  }
  return out.join(' ');
}

function buildFromSentences(
  targetCount: number,
  difficulty: Difficulty,
  topic: Topic | 'all',
  options: ContentOptions,
  rng: () => number,
): string[] {
  let pool = VIETNAMESE_SENTENCES.filter((s) => {
    const matchDiff =
      difficulty === 'kho'
        ? s.difficulty === 'kho' || s.difficulty === 'vua'
        : s.difficulty === difficulty;
    const matchTopic = topic === 'all' || s.topic === topic;
    return matchDiff && matchTopic;
  });

  if (pool.length < 4) {
    pool = VIETNAMESE_SENTENCES.filter((s) => s.difficulty === difficulty);
  }
  if (pool.length === 0) {
    pool = VIETNAMESE_SENTENCES;
  }

  const tokens: string[] = [];
  let lastIdx = -1;

  while (tokens.length < targetCount) {
    let idx = Math.floor(rng() * pool.length);
    if (pool.length > 1 && idx === lastIdx) {
      idx = (idx + 1) % pool.length;
    }
    lastIdx = idx;

    const sentence = stripPunctuationAndCase(pool[idx]!.text, options);
    const words = sentence.split(' ').filter(Boolean);

    for (let i = 0; i < words.length && tokens.length < targetCount; i++) {
      tokens.push(words[i]!);
      if (options.numbers && tokens.length < targetCount && tokens.length % 11 === 0) {
        const num = SAMPLE_NUMBERS[Math.floor(rng() * SAMPLE_NUMBERS.length)]!;
        tokens.push(num);
      }
    }
  }

  return tokens;
}

function buildFromWords(
  targetCount: number,
  difficulty: Difficulty,
  topic: Topic | 'all',
  options: ContentOptions,
  rng: () => number,
): string[] {
  let pool = VIETNAMESE_WORDS.filter((w) => {
    const matchDiff =
      difficulty === 'de'
        ? w.difficulty === 'de'
        : difficulty === 'vua'
          ? w.difficulty === 'vua' || w.difficulty === 'de'
          : w.difficulty === 'kho' || w.difficulty === 'vua';
    const matchTopic = topic === 'all' || w.topic === topic;
    return matchDiff && matchTopic;
  });

  if (pool.length < 15) {
    pool = VIETNAMESE_WORDS.filter((w) => w.difficulty === difficulty);
  }

  const tokens: string[] = [];
  let lastWord = '';
  let nextCapitalize = options.uppercase;

  while (tokens.length < targetCount) {
    if (options.numbers && tokens.length > 0 && rng() < 0.08) {
      const num = SAMPLE_NUMBERS[Math.floor(rng() * SAMPLE_NUMBERS.length)]!;
      tokens.push(num);
      continue;
    }

    const entry = pool[Math.floor(rng() * pool.length)]!;
    if (entry.word === lastWord && pool.length > 1) {
      continue;
    }
    lastWord = entry.word;

    const phraseParts = normalizeTargetText(entry.word).split(' ');
    for (let i = 0; i < phraseParts.length && tokens.length < targetCount; i++) {
      let part = phraseParts[i]!;
      if (!options.uppercase) {
        part = part.toLocaleLowerCase('vi-VN');
      } else if (nextCapitalize || rng() < 0.14) {
        part = capitalizeFirst(part);
        nextCapitalize = false;
      }

      if (options.punctuation && i === phraseParts.length - 1 && rng() < 0.16) {
        const mark = PUNCTUATION_MARKS[Math.floor(rng() * PUNCTUATION_MARKS.length)]!;
        part += mark;
        if (options.uppercase && (mark === '.' || mark === '?' || mark === '!')) {
          nextCapitalize = true;
        }
      }

      tokens.push(part);
    }
  }

  return tokens;
}

export function listPassagesByFilter(
  difficulty?: Difficulty,
  topic?: Topic | 'all',
): PassageEntry[] {
  return VIETNAMESE_PASSAGES.filter((p) => {
    const matchDiff = !difficulty || p.difficulty === difficulty;
    const matchTopic = !topic || topic === 'all' || p.topic === topic;
    return matchDiff && matchTopic;
  });
}

/**
 * Build a deterministic practice drill from a list of words: every word appears several
 * times in shuffled order, never twice in a row.
 */
export function buildPracticeText(words: string[], seed: number, minTokens = 24): string {
  const clean = Array.from(
    new Set(words.map((w) => normalizeTargetText(w)).filter((w) => w.length > 0)),
  );
  if (clean.length === 0) return '';
  const rng = createSeededRandom(seed);
  const target = Math.min(150, Math.max(minTokens, clean.length * 3));
  const tokens: string[] = [];
  while (tokens.length < target) {
    const round = [...clean];
    for (let i = round.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [round[i], round[j]] = [round[j]!, round[i]!];
    }
    if (round.length > 1 && round[0] === tokens[tokens.length - 1]) {
      [round[0], round[1]] = [round[1]!, round[0]!];
    }
    tokens.push(...round);
  }
  return tokens.slice(0, target).join(' ');
}
