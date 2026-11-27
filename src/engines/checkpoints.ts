/**
 * Checkpoint_Engine (Requirements 41.1 to 41.5 and 44.4, design "Checkpoint engine").
 *
 * - Placement: c = max(1, round(P / 20)) Checkpoints, halves up, at pages min(20k, P).
 * - Automatic questions: a sentence from the Canonical_Pages since the previous Checkpoint
 *   with one word of 5 or more letters blanked out, two other words of those pages as the
 *   wrong answers, all picked by `rng(seed)` seeded from the book id and checkpoint index.
 * - Verification of a written question against a passage's text.
 *
 * Pure TypeScript: no React, React Native or DOM imports. Refusals are typed results.
 */
import type { BookId } from '../domain/bundledBook';
import type { AnswerIndex, Checkpoint, CheckpointDraft, Passage, VerifyResult } from '../domain/checkpoints';
import { isSpaceCode, locate } from './pagination';
import { rng, type Rng } from './rng';

/** One automatic Checkpoint every 20 Canonical_Pages (41.1). */
export const CHECKPOINT_SPACING = 20;
/** Shortest word that may be blanked out or offered as a wrong answer (41.3). */
export const MIN_BLANK_LETTERS = 5;
/** Shortest right-answer word checked against the passage (44.4). */
export const MIN_VERIFY_LETTERS = 4;
/** Sentences with at least this many words are preferred, so the blank has context. */
export const MIN_SENTENCE_WORDS = 6;
/** What stands in the question where the right answer was. */
export const BLANK = '_____';

// ---------------------------------------------------------------------------
// Placement (41.1, 41.2)
// ---------------------------------------------------------------------------

/** c = max(1, round(P / 20)), rounding halves up; 0 for a page count below 1. */
export function checkpointCount(pages: number): number {
  if (!Number.isInteger(pages) || pages < 1) return 0;
  return Math.max(1, Math.floor(pages / CHECKPOINT_SPACING + 0.5));
}

/** The automatic Checkpoint pages min(20k, P) for k = 1 to c, strictly increasing (41.1, 41.2). */
export function placeCheckpoints(pages: number): number[] {
  const c = checkpointCount(pages);
  const out: number[] = [];
  for (let k = 1; k <= c; k++) out.push(Math.min(CHECKPOINT_SPACING * k, pages));
  return out;
}

/** The Canonical_Pages since the previous Checkpoint, through Checkpoint k (1-based), or null. */
export function checkpointPassage(pages: number, k: number): Passage | null {
  const placed = placeCheckpoints(pages);
  if (!Number.isInteger(k) || k < 1 || k > placed.length) return null;
  return { from: k === 1 ? 1 : placed[k - 2] + 1, to: placed[k - 1] };
}

// ---------------------------------------------------------------------------
// Words and sentences
// ---------------------------------------------------------------------------

/** A `[start, end)` range of the reading text. */
export interface TextSpan {
  start: number;
  end: number;
}

/**
 * Whether a UTF-16 unit is a letter. ASCII is checked by code; other characters count as
 * letters when they have distinct cases (Latin, Greek, Cyrillic), which avoids depending on
 * Unicode property escapes in the JS engine.
 */
function isLetterAt(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  if (c < 128) return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  const ch = text[i];
  return ch.toLowerCase() !== ch.toUpperCase();
}

/** Maximal runs of letters in `text[from, to)`. "Razumikhin's" gives "Razumikhin" and "s". */
export function letterRuns(text: string, from = 0, to = text.length): TextSpan[] {
  const out: TextSpan[] = [];
  let i = from;
  while (i < to) {
    if (!isLetterAt(text, i)) {
      i++;
      continue;
    }
    const start = i;
    while (i < to && isLetterAt(text, i)) i++;
    out.push({ start, end: i });
  }
  return out;
}

const SENTENCE_END = /[.!?]/;
const CLOSERS = /["'\u201d\u2019)\]_]/;
/** Titles whose full stop never ends a sentence in the bundled classics ("Mrs. Rabbit", "Mr. McGregor"). */
const TITLES = new Set(['mr', 'mrs', 'messrs', 'dr', 'st', 'mme', 'mlle', 'rev', 'capt', 'col', 'gen', 'lt', 'sgt', 'prof', 'hon', 'jr', 'sr']);

/** Whether the `.` at `dot` closes a title or a single-letter initial ("J. Watson") rather than a sentence. */
function abbreviationDot(text: string, ps: number, dot: number): boolean {
  let k = dot;
  while (k > ps && isLetterAt(text, k - 1)) k--;
  if (k === dot || (k > ps && !isSpaceCode(text.charCodeAt(k - 1)) && !CLOSERS.test(text[k - 1]))) return false;
  const word = text.slice(k, dot);
  // "I." mostly ends a sentence ("taller than I."), so it is no initial
  return TITLES.has(word.toLowerCase()) || (word.length === 1 && word !== 'I' && word === word.toUpperCase());
}

/** Sentences of one paragraph `[ps, pe)`: each ends after `.`, `!` or `?` (and closers) before a space, or at the paragraph end; the full stop of a title or an initial does not end one. */
function paragraphSentences(text: string, ps: number, pe: number, out: TextSpan[]): void {
  let i = ps;
  while (i < pe) {
    while (i < pe && isSpaceCode(text.charCodeAt(i))) i++;
    if (i >= pe) return;
    const start = i;
    let end = -1;
    for (; i < pe; i++) {
      if (!SENTENCE_END.test(text[i])) continue;
      if (text[i] === '.' && abbreviationDot(text, ps, i)) continue;
      let j = i + 1;
      while (j < pe && CLOSERS.test(text[j])) j++;
      if (j >= pe || isSpaceCode(text.charCodeAt(j))) {
        end = j;
        break;
      }
    }
    if (end < 0) {
      end = pe;
      while (end > start && isSpaceCode(text.charCodeAt(end - 1))) end--;
    }
    out.push({ start, end });
    i = end;
  }
}

/** Sentences lying wholly inside `text[from, to)`, in text order. */
export function sentencesIn(text: string, from: number, to: number): TextSpan[] {
  const all: TextSpan[] = [];
  let ps = text.lastIndexOf('\n', from - 1) + 1;
  while (ps < to) {
    const nl = text.indexOf('\n', ps);
    const pe = nl < 0 ? text.length : nl;
    paragraphSentences(text, ps, pe, all);
    ps = pe + 1;
  }
  return all.filter((s) => s.start >= from && s.end <= to);
}

// ---------------------------------------------------------------------------
// Automatic questions (41.3 to 41.5)
// ---------------------------------------------------------------------------

/** A book's reading text and its Canonical_Page boundaries (length P + 1). */
export interface PagedText {
  text: string;
  canonicalOffsets: readonly number[];
}

export interface QuestionBook extends PagedText {
  id: BookId;
}

export interface GeneratedQuestion {
  checkpoint: Checkpoint;
  /** The source sentence in the reading text. */
  sentence: TextSpan;
  /** The blanked word (the right answer) in the reading text. */
  blank: TextSpan;
}

export type QuestionRefusal = 'no_such_checkpoint' | 'no_usable_sentence';

export type QuestionResult = { ok: true; question: GeneratedQuestion } | { ok: false; reason: QuestionRefusal };

/** 32-bit FNV-1a of a string, the seed of a question's `rng`. */
export function hashSeed(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The seed key of automatic Checkpoint k of a book. */
export function questionSeed(bookId: BookId, k: number): number {
  return hashSeed(`${bookId}#${k}`);
}

const pick = (r: Rng, n: number): number => Math.min(n - 1, Math.floor(r() * n));

interface Candidate {
  sentence: TextSpan;
  /** Words of 5 or more letters in the sentence. */
  long: TextSpan[];
  /** Lower-case forms of every word in the sentence. */
  words: Set<string>;
}

/** Distinct words of 5 or more letters of the passage, keyed lower-case, first form kept, in text order. */
function wordPool(text: string, from: number, to: number): Map<string, string> {
  const pool = new Map<string, string>();
  for (const w of letterRuns(text, from, to)) {
    if (w.end - w.start < MIN_BLANK_LETTERS) continue;
    const form = text.slice(w.start, w.end);
    const key = form.toLowerCase();
    if (!pool.has(key)) pool.set(key, form);
  }
  return pool;
}

function candidates(book: PagedText, from: number, to: number): Candidate[] {
  const { text, canonicalOffsets } = book;
  const all: Candidate[] = [];
  for (const sentence of sentencesIn(text, from, to)) {
    // A sentence on one Canonical_Page, so the question can name the page that holds it.
    if (locate(canonicalOffsets, sentence.start) !== locate(canonicalOffsets, sentence.end - 1)) continue;
    const runs = letterRuns(text, sentence.start, sentence.end);
    const long = runs.filter((w) => w.end - w.start >= MIN_BLANK_LETTERS);
    if (long.length === 0) continue;
    all.push({ sentence, long, words: new Set(runs.map((w) => text.slice(w.start, w.end).toLowerCase())) });
  }
  const full = all.filter((c) => c.words.size >= MIN_SENTENCE_WORDS);
  return full.length > 0 ? full : all;
}

/**
 * Two wrong answers from the pool, different from the answer and from each other; words of
 * the source sentence are avoided while the pool has enough others. Null when it has not.
 */
function wrongAnswers(r: Rng, pool: Map<string, string>, answerKey: string, sentenceWords: Set<string>): [string, string] | null {
  const others = [...pool.keys()].filter((k) => k !== answerKey);
  const outside = others.filter((k) => !sentenceWords.has(k));
  const from = outside.length >= 2 ? outside : others;
  if (from.length < 2) return null;
  const i = pick(r, from.length);
  let j = pick(r, from.length - 1);
  if (j >= i) j++;
  return [pool.get(from[i]) as string, pool.get(from[j]) as string];
}

/**
 * The automatic question of Checkpoint k (1-based) of a book (41.3 to 41.5). The same book
 * and k always give the same question. The answer page is the page of the source sentence.
 */
export function makeQuestion(book: QuestionBook, k: number): QuestionResult {
  const { text, canonicalOffsets } = book;
  const pages = canonicalOffsets.length - 1;
  const passage = checkpointPassage(pages, k);
  if (passage === null) return { ok: false, reason: 'no_such_checkpoint' };
  const placed = passage.to;
  const from = canonicalOffsets[passage.from - 1];
  const to = canonicalOffsets[passage.to];
  const found = candidates(book, from, to);
  if (found.length === 0) return { ok: false, reason: 'no_usable_sentence' };
  const pool = wordPool(text, from, to);
  const r = rng(questionSeed(book.id, k));

  const first = pick(r, found.length);
  for (let n = 0; n < found.length; n++) {
    const cand = found[(first + n) % found.length];
    const blank = cand.long[pick(r, cand.long.length)];
    const right = text.slice(blank.start, blank.end);
    const wrong = wrongAnswers(r, pool, right.toLowerCase(), cand.words);
    if (wrong === null) continue;
    const rightIndex = pick(r, 3) as AnswerIndex;
    const answers = [...wrong];
    answers.splice(rightIndex, 0, right);
    const { sentence } = cand;
    return {
      ok: true,
      question: {
        sentence,
        blank,
        checkpoint: {
          id: `${book.id}:auto:${k}`,
          bookId: book.id,
          page: placed,
          question: text.slice(sentence.start, blank.start) + BLANK + text.slice(blank.end, sentence.end),
          answers: answers as [string, string, string],
          rightIndex,
          explanation: text.slice(sentence.start, sentence.end),
          answerPage: locate(canonicalOffsets, sentence.start),
        },
      },
    };
  }
  return { ok: false, reason: 'no_usable_sentence' };
}

/** The automatic question of every Checkpoint of a book, in page order; refused ones are left out. */
export function makeQuestions(book: QuestionBook): GeneratedQuestion[] {
  const out: GeneratedQuestion[] = [];
  const c = checkpointCount(book.canonicalOffsets.length - 1);
  for (let k = 1; k <= c; k++) {
    const res = makeQuestion(book, k);
    if (res.ok) out.push(res.question);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Verification of a written question (44.4)
// ---------------------------------------------------------------------------

/** Distinct lower-case words of 4 or more letters in an answer. */
export function answerWords(answer: string): string[] {
  const words = letterRuns(answer)
    .filter((w) => w.end - w.start >= MIN_VERIFY_LETTERS)
    .map((w) => answer.slice(w.start, w.end).toLowerCase());
  return [...new Set(words)];
}

function wordSet(text: string, from: number, to: number): Set<string> {
  return new Set(letterRuns(text, from, to).map((w) => text.slice(w.start, w.end).toLowerCase()));
}

/** An answer meets the test when it has words of 4 or more letters and each is in `words`. */
function meetsTest(answer: string, words: Set<string>): boolean {
  const need = answerWords(answer);
  return need.length > 0 && need.every((w) => words.has(w));
}

/**
 * Verifies a written question against a passage (44.4): found when each word of 4 or more
 * letters of the right answer is in the passage's text and no wrong answer meets the same
 * test. Reports the Canonical_Page of the passage holding most of those words, the earliest
 * on ties. A passage outside the book, or reversed, is not found.
 */
export function verifyQuestion(
  draft: Pick<CheckpointDraft, 'rightAnswer' | 'wrongAnswers'>,
  passage: Passage,
  book: PagedText
): VerifyResult {
  const { text, canonicalOffsets } = book;
  const pages = canonicalOffsets.length - 1;
  const { from, to } = passage;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > pages || from > to) {
    return { found: false };
  }
  const words = wordSet(text, canonicalOffsets[from - 1], canonicalOffsets[to]);
  if (!meetsTest(draft.rightAnswer, words)) return { found: false };
  if (draft.wrongAnswers.some((w) => meetsTest(w, words))) return { found: false };

  const need = answerWords(draft.rightAnswer);
  let best = from;
  let bestCount = -1;
  for (let p = from; p <= to; p++) {
    const onPage = wordSet(text, canonicalOffsets[p - 1], canonicalOffsets[p]);
    const count = need.filter((w) => onPage.has(w)).length;
    if (count > bestCount) {
      best = p;
      bestCount = count;
    }
  }
  return { found: true, page: best };
}
