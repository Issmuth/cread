/**
 * Reader_Screen layout and progress rules (Requirements 17.5, 17.6, 36.7, 37.6, 37.8, 37.9, 38.1,
 * 38.5, 42.6): chapter spans, the pages a turn reads past, what a forward turn opens, the footer's
 * next Checkpoint, and the pieces each laid-out line is drawn from.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { Heading } from '../domain/bundledBook';
import { isSpaceCode, locate } from './pagination';

// ---------------------------------------------------------------------------
// Chapters (17.5): as the Text_Pipeline divides the book; no chapter headings is one chapter.
// ---------------------------------------------------------------------------

export interface ChapterSpan {
  /** 1-based chapter number, the index of its heading among the book's chapter headings. */
  readonly number: number;
  /** Offset of the chapter heading, or null for a book without chapter headings. */
  readonly heading: number | null;
  /** `[start, end)` in the reading text. */
  readonly start: number;
  readonly end: number;
}

/** Largest index `i` with `sorted[i] <= value`, or -1. */
function floorIndex(sorted: readonly number[], value: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= value) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

/**
 * The book's chapters. Chapter `n` starts at its heading, or at the part headings standing directly
 * before it ("PART II" then "CHAPTER I"), so a part title opens the chapter it heads; the first
 * chapter also holds the front matter from offset 0. The spans partition the text.
 */
const LISTED = /\b(?:chapter|part|book)\b/gi;

/**
 * A heading paragraph that names several headings at once ("CHAPTER I CHAPTER II … CHAPTER VII"):
 * a line of the book's own printed contents, not the start of a chapter.
 */
export function isListedHeading(heading: Heading): boolean {
  return (heading.title.match(LISTED) ?? []).length > 1;
}

/**
 * The book's chapters. Each chapter keeps its number among all the book's chapter headings (the
 * numbering the Repository_Layer uses), but a listed heading of the printed contents opens no
 * chapter. Chapter `n` starts at its heading, or at the part headings standing directly before it
 * ("PART II" then "CHAPTER I"), so a part title opens the chapter it heads; the first chapter also
 * holds the front matter from offset 0. The spans partition the text.
 */
export function chapterSpans(
  textLength: number,
  headings: readonly Heading[],
  paragraphStarts: readonly number[],
): ChapterSpan[] {
  const chapters = headings
    .filter((h) => h.level === 'chapter')
    .map((heading, i) => ({ heading, number: i + 1 }))
    .filter((c) => !isListedHeading(c.heading));
  if (chapters.length === 0) return [{ number: 1, heading: null, start: 0, end: textLength }];
  const partAt = new Set(headings.filter((h) => h.level === 'part').map((h) => h.offset));
  const starts: number[] = [];
  chapters.forEach(({ heading }, i) => {
    if (i === 0) {
      starts.push(0);
      return;
    }
    let p = floorIndex(paragraphStarts, heading.offset);
    while (p > 0 && partAt.has(paragraphStarts[p - 1])) p--;
    const start = p >= 0 ? paragraphStarts[p] : heading.offset;
    starts.push(Math.max(start, starts[starts.length - 1] + 1));
  });
  return chapters.map((c, i) => ({
    number: c.number,
    heading: c.heading.offset,
    start: starts[i],
    end: i + 1 < starts.length ? starts[i + 1] : textLength,
  }));
}

/**
 * The headings of the text itself: the printed contents' listed headings left out, with the part
 * headings that only head such a list ("PART I" over "CHAPTER I CHAPTER II …").
 */
export function bodyHeadings(headings: readonly Heading[]): Heading[] {
  return headings.filter((h, i) => {
    if (isListedHeading(h)) return false;
    const next = headings[i + 1];
    if (h.level === 'part' && next !== undefined && isListedHeading(next)) return false;
    // the printed contents' last part line ("PART VI" over the epilogue) heads no list, but its title
    // comes again in the text: a part named twice is the contents' line the first time (device review,
    // 30 Nov: the hunt and the Book_Search named Part 1 "Part 2")
    return !(h.level === 'part' && headings.slice(i + 1).some((later) => later.level === 'part' && later.title === h.title));
  });
}

export interface ContentsChapter {
  readonly span: ChapterSpan;
  /** 1-based number inside its part (or the book, without parts). */
  readonly inPart: number;
}

export interface ContentsPart {
  /** 1-based number among the book's parts, or 0 for a book without parts. */
  readonly number: number;
  readonly chapters: readonly ContentsChapter[];
}

/**
 * Parts and chapters for the Contents_Screen (40.2): each chapter span under the last part heading
 * before it, parts without a chapter of their own (those of the printed contents) left out.
 */
export function contentsTree(spans: readonly ChapterSpan[], headings: readonly Heading[]): ContentsPart[] {
  const parts = headings.filter((h) => h.level === 'part' && !isListedHeading(h)).map((h) => h.offset);
  const groups = new Map<number, ChapterSpan[]>();
  for (const span of spans) {
    // the chapter belongs to the last part heading before its own heading
    const i = floorIndex(parts, span.heading ?? span.start);
    const key = i < 0 ? -1 : parts[i];
    const list = groups.get(key) ?? [];
    list.push(span);
    groups.set(key, list);
  }
  const keys = [...groups.keys()].sort((a, b) => a - b);
  const withParts = keys.some((k) => k >= 0);
  if (!withParts) {
    return [{ number: 0, chapters: spans.map((span, i) => ({ span, inPart: i + 1 })) }];
  }
  return keys.map((key, i) => ({
    number: i + 1,
    chapters: (groups.get(key) ?? []).map((span, j) => ({ span, inPart: j + 1 })),
  }));
}

/** Index of the chapter span holding `offset` (clamped into the book). */
export function chapterIndexAt(spans: readonly ChapterSpan[], offset: number): number {
  const i = floorIndex(
    spans.map((s) => s.start),
    offset,
  );
  return Math.max(0, i);
}

// ---------------------------------------------------------------------------
// Progress (36.7, 37.6, 37.8, 37.9)
// ---------------------------------------------------------------------------

/** Whole percent of `pages` that `page` is (`26` for page 112 of 430). */
export function percentOf(page: number, pages: number): number {
  if (pages <= 0) return 0;
  return Math.round((Math.min(Math.max(page, 0), pages) / pages) * 100);
}

/** The Canonical_Page shown at `offset` ("Page {p} of {P}"). */
export function pageAt(canonicalOffsets: readonly number[], offset: number): number {
  return locate(canonicalOffsets, offset);
}

/** The highest Canonical_Page read to its end once the text up to `readTo` (exclusive) is read; 0 for none. */
export function pagesReadThrough(canonicalOffsets: readonly number[], readTo: number): number {
  const pages = canonicalOffsets.length - 1;
  if (pages < 1) return 0;
  return Math.min(pages, Math.max(0, floorIndex(canonicalOffsets, readTo)));
}

export interface CheckpointMark {
  readonly id: string;
  readonly page: number;
  readonly passed: boolean;
}

/**
 * The next unpassed Checkpoint at or after `page` and the Canonical_Pages to it ("Checkpoint in {k}
 * pages", 37.6, 39.1); null when none lies ahead.
 */
export function nextCheckpoint(
  checkpoints: readonly CheckpointMark[],
  page: number,
): { readonly mark: CheckpointMark; readonly pagesTo: number } | null {
  const mark = [...checkpoints].filter((c) => !c.passed && c.page >= page).sort((a, b) => a.page - b.page)[0];
  if (mark === undefined) return null;
  return { mark, pagesTo: Math.max(0, mark.page - page) };
}

/**
 * The reader foot's "Checkpoint in k pages": pages from the last Canonical_Page the screen shows to the
 * next unpassed checkpoint from the first, 0 when the screen holds it (device review: the last screen
 * of a book said "in 4 pages" with the checkpoint on it). Null when none is left.
 */
export function pagesToCheckpoint(checkpoints: readonly CheckpointMark[], firstShown: number, lastShown: number): number | null {
  const next = nextCheckpoint(checkpoints, firstShown);
  return next === null ? null : Math.max(0, next.mark.page - lastShown);
}

export type TurnOutcome =
  | { readonly kind: 'page' }
  | { readonly kind: 'checkpoint'; readonly id: string }
  | { readonly kind: 'chapterDone'; readonly chapter: number }
  | { readonly kind: 'finished' };

export interface ForwardTurnInput {
  readonly canonicalOffsets: readonly number[];
  /** The Furthest_Page before the turn. */
  readonly furthest: number;
  /** The end (exclusive) of the Screen_Page turned from. */
  readonly readTo: number;
  readonly checkpoints: readonly CheckpointMark[];
  /** The Screen_Page turned from is the last of its chapter. */
  readonly lastOfChapter: boolean;
  readonly chapter: number;
  readonly lastChapter: boolean;
}

export interface ForwardTurn {
  /** The new Furthest_Page to record (37.9), or null when the turn reads no new page. */
  readonly newFurthest: number | null;
  readonly outcome: TurnOutcome;
  /**
   * Whether the reader moves on to a next Screen_Page: not from the book's last page, and not past an
   * unpassed Checkpoint (the gate).
   */
  readonly advance: boolean;
}

/**
 * The Checkpoint reading stops at: the first unpassed one (device review, 30 Nov: "pages beyond an
 * unpassed checkpoint shouldn't even load"). A miss leaves it unpassed, so the gate holds until the
 * question is answered right.
 */
export function gateCheckpoint(checkpoints: readonly CheckpointMark[]): CheckpointMark | null {
  return [...checkpoints].filter((c) => !c.passed).sort((a, b) => a.page - b.page)[0] ?? null;
}

/** The reading-text offset where the gate's Canonical_Page ends: no text at or past it is shown. */
export function gateOffset(canonicalOffsets: readonly number[], checkpoints: readonly CheckpointMark[]): number | null {
  const gate = gateCheckpoint(checkpoints);
  if (gate === null) return null;
  const pages = canonicalOffsets.length - 1;
  if (pages < 1) return null;
  return canonicalOffsets[Math.min(Math.max(1, gate.page), pages)];
}

/**
 * What a forward turn does: the pages it reads past for the first time (37.9); at an unpassed
 * Checkpoint the turn stops there and opens it, each time, until it is passed (37.8, the gate);
 * else the Chapter_Done_Screen at a chapter end (17.5) or the Finished_Screen at the book's end
 * (17.6). The reader shows a chapter's Chapter_Done_Screen only once (`useTurns`).
 */
export function forwardTurn(input: ForwardTurnInput): ForwardTurn {
  const reached = pagesReadThrough(input.canonicalOffsets, input.readTo);
  const newFurthest = reached > input.furthest ? reached : null;
  const bookEnd = input.lastOfChapter && input.lastChapter;
  const gate = gateCheckpoint(input.checkpoints);
  const crossed = gate !== null && gate.page <= reached ? gate : undefined;
  let outcome: TurnOutcome = { kind: 'page' };
  if (crossed !== undefined) outcome = { kind: 'checkpoint', id: crossed.id };
  else if (bookEnd) outcome = { kind: 'finished' };
  else if (input.lastOfChapter) outcome = { kind: 'chapterDone', chapter: input.chapter };
  return { newFurthest, outcome, advance: !bookEnd && crossed === undefined };
}

// ---------------------------------------------------------------------------
// Words and marks on a page (38.1, 38.5, 42.6)
// ---------------------------------------------------------------------------

export interface TextSpan {
  readonly start: number;
  readonly end: number;
}

const isWordChar = (ch: string | undefined): boolean =>
  ch !== undefined && (ch.toLowerCase() !== ch.toUpperCase() || (ch >= '0' && ch <= '9'));

/**
 * The first whole-word, case-insensitive occurrence of each dictionary word in `[start, end)`, as the
 * Prototype marks one `.w` per word on the page. Sorted by offset.
 */
export function dictionaryMarks(
  text: string,
  start: number,
  end: number,
  words: readonly string[],
): (TextSpan & { readonly word: string })[] {
  const slice = text.slice(start, end).toLowerCase();
  const out: (TextSpan & { readonly word: string })[] = [];
  for (const word of words) {
    const w = word.toLowerCase();
    if (w.length === 0) continue;
    for (let i = slice.indexOf(w); i >= 0; i = slice.indexOf(w, i + 1)) {
      if (!isWordChar(slice[i - 1]) && !isWordChar(slice[i + w.length])) {
        out.push({ start: start + i, end: start + i + w.length, word });
        break;
      }
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** The words (whitespace-separated runs) of `[start, end)`, for Read aloud (42.6, 42.7). */
export function wordSpans(text: string, start: number, end: number): TextSpan[] {
  const out: TextSpan[] = [];
  let o = start;
  while (o < end) {
    while (o < end && isSpaceCode(text.charCodeAt(o))) o++;
    if (o >= end) break;
    const s = o;
    while (o < end && !isSpaceCode(text.charCodeAt(o))) o++;
    out.push({ start: s, end: o });
  }
  return out;
}

/** The word holding `offset`, or null when it falls in whitespace or outside the words. */
export function wordAt(words: readonly TextSpan[], offset: number): TextSpan | null {
  const i = floorIndex(
    words.map((w) => w.start),
    offset,
  );
  if (i < 0) return null;
  return offset < words[i].end ? words[i] : null;
}

/**
 * Where a margin note on Canonical_Page `page` is pinned: the page's first character, moved past
 * heading paragraphs to the first body paragraph, so the note sits beside a line of prose (38.5).
 */
export function noteAnchor(
  canonicalOffsets: readonly number[],
  page: number,
  paragraphStarts: readonly number[],
  headingOffsets: ReadonlySet<number>,
): number {
  const pages = canonicalOffsets.length - 1;
  const at = canonicalOffsets[Math.min(Math.max(page, 1), Math.max(pages, 1)) - 1] ?? 0;
  let p = Math.max(0, floorIndex(paragraphStarts, at));
  if (paragraphStarts[p] !== at && !headingOffsets.has(paragraphStarts[p])) return at;
  while (p < paragraphStarts.length && headingOffsets.has(paragraphStarts[p])) p++;
  return p < paragraphStarts.length ? Math.max(at, paragraphStarts[p]) : at;
}

/** What a piece of a line is marked with. */
export interface PieceFlags {
  /** A dictionary word (`.w`), with its dictionary key. */
  readonly word?: string;
  /** Inside the Current_Hunt_Line's target sentence. */
  readonly hunt: boolean;
  /** The word being read aloud (`.say`). */
  readonly say: boolean;
}

export type LinePiece =
  | ({ readonly kind: 'text'; readonly start: number; readonly end: number } & PieceFlags)
  | ({ readonly kind: 'gap'; readonly start: number; readonly end: number } & PieceFlags);

export interface LineMarks {
  readonly words?: readonly (TextSpan & { readonly word: string })[];
  readonly hunt?: TextSpan | null;
  readonly say?: TextSpan | null;
}

const covers = (span: TextSpan | null | undefined, s: number, e: number): boolean =>
  span !== null && span !== undefined && span.start <= s && e <= span.end;

/**
 * The pieces a line `[start, end)` is drawn from, in order: text runs cut at every mark edge and the
 * whitespace gaps between words. With `merge`, neighbouring unmarked text and gaps join into one text
 * run (used when no word spacing is set, so a run draws exactly as measured). The pieces cover the
 * line exactly.
 */
export function linePieces(text: string, start: number, end: number, marks: LineMarks, merge: boolean): LinePiece[] {
  const cuts = new Set<number>();
  const edge = (span: TextSpan | null | undefined) => {
    if (span === null || span === undefined) return;
    if (span.start > start && span.start < end) cuts.add(span.start);
    if (span.end > start && span.end < end) cuts.add(span.end);
  };
  marks.words?.forEach(edge);
  edge(marks.hunt);
  edge(marks.say);

  const raw: LinePiece[] = [];
  let o = start;
  while (o < end) {
    const gap = isSpaceCode(text.charCodeAt(o));
    let e = o + 1;
    while (e < end && isSpaceCode(text.charCodeAt(e)) === gap && !cuts.has(e)) e++;
    const word = gap ? undefined : marks.words?.find((w) => w.start <= o && e <= w.end)?.word;
    const flags = { hunt: covers(marks.hunt, o, e), say: !gap && covers(marks.say, o, e) };
    raw.push(word === undefined ? { kind: gap ? 'gap' : 'text', start: o, end: e, ...flags } : { kind: 'text', start: o, end: e, word, ...flags });
    o = e;
  }
  if (!merge) return raw;

  const out: LinePiece[] = [];
  const plain = (p: LinePiece) => p.word === undefined && !p.say;
  for (const piece of raw) {
    const last = out[out.length - 1];
    if (last !== undefined && plain(last) && plain(piece) && last.hunt === piece.hunt) {
      out[out.length - 1] = { ...last, kind: 'text', end: piece.end };
    } else {
      out.push(piece.kind === 'gap' && plain(piece) ? { ...piece, kind: 'text' } : piece);
    }
  }
  return out;
}

const isApostrophe = (ch: string | undefined): boolean => ch === "'" || ch === '’';

/**
 * The word at `offset` in `text`, for a long press (decision I84): its letters and digits, with an inner
 * apostrophe ("don't", "o’clock"); a press just after a word takes that word, one on a mark just before
 * a word the word it opens. `lookup` is the word to
 * look up: lower case, without a possessive "'s".
 */
export function wordAround(text: string, offset: number): (TextSpan & { readonly word: string; readonly lookup: string }) | null {
  let at = offset;
  if (!isWordChar(text[at])) {
    if (isWordChar(text[at - 1])) at -= 1;
    // an opening mark (“, (, —) takes the word it opens
    else if (isWordChar(text[at + 1])) at += 1;
    else return null;
  }
  let start = at;
  while (start > 0 && (isWordChar(text[start - 1]) || (isApostrophe(text[start - 1]) && isWordChar(text[start - 2])))) start--;
  let end = at + 1;
  while (end < text.length && (isWordChar(text[end]) || (isApostrophe(text[end]) && isWordChar(text[end + 1])))) end++;
  const word = text.slice(start, end);
  const lookup = word
    .toLowerCase()
    .replace(/['’]s$/, '')
    .replace(/’/g, "'");
  return { start, end, word, lookup };
}

/**
 * The character offset at `x` along a line drawn as `pieces`: each piece is `width(text)` wide, a gap
 * `gapWidth`. Measures prefixes of the piece under `x` to find the character there.
 */
export function offsetAtX(
  text: string,
  pieces: readonly Pick<LinePiece, 'start' | 'end' | 'kind'>[],
  x: number,
  width: (s: string) => number,
  gapWidth: number,
): number | null {
  let left = 0;
  for (const p of pieces) {
    const content = text.slice(p.start, p.end);
    const w = p.kind === 'gap' ? gapWidth : width(content);
    if (x < left + w) {
      if (p.kind === 'gap') return null;
      // the first character whose right edge passes x
      let lo = 0;
      let hi = content.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (left + width(content.slice(0, mid + 1)) > x) hi = mid;
        else lo = mid + 1;
      }
      return p.start + lo;
    }
    left += w;
  }
  return null;
}

/** The sentence around `[start, end)`, at most `max` characters, for the dictionary card's context. */
export function sentenceAround(text: string, start: number, end: number, max = 220): string {
  let s = start;
  while (s > 0 && !/[.!?\n]/.test(text[s - 1] ?? '')) s--;
  // the previous sentence's closing quote or bracket ("…then?” Zossimov…") is not this one's (device review)
  while (s < start && /[\s\u201d\u2019"')\]]/.test(text[s] ?? '')) s++;
  let e = end;
  while (e < text.length && !/[.!?\n]/.test(text[e] ?? '')) e++;
  const sentence = text.slice(s, Math.min(text.length, e + 1)).trim().replace(/\s+/g, ' ');
  if (sentence.length <= max) return sentence;
  const from = Math.max(0, start - s - Math.floor(max / 2));
  return `…${sentence.slice(from, from + max - 2).trim()}…`;
}
