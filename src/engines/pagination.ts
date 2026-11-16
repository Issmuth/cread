/**
 * Pagination_Engine (Requirement 36, design "Pagination (36)").
 *
 * - Canonical_Pages: exactly P pages per book, cut at word starts, identical on every device.
 * - Screen_Pages: a greedy line breaker over an injected `TextMeasurer`, giving
 *   `[start, end)` ranges that partition the text exactly.
 * - Position retention: `pageContaining(ranges, offset)`.
 * - Prefetch: a lazy `ScreenPager` that keeps `PREFETCH_AHEAD` pages ready past the current one.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */

/** Same set as the JS `\s` class, checked by char code so long books page quickly. */
export function isSpaceCode(c: number): boolean {
  return (
    (c >= 9 && c <= 13) ||
    c === 32 ||
    c === 160 ||
    c === 5760 ||
    (c >= 8192 && c <= 8202) ||
    c === 8232 ||
    c === 8233 ||
    c === 8239 ||
    c === 8287 ||
    c === 12288 ||
    c === 65279
  );
}

/**
 * Word-start offsets strictly inside the text: every `o` in (0, len) where `text[o-1]` is
 * whitespace and `text[o]` is not. Cutting at these offsets always falls between words.
 */
export function wordStarts(text: string): number[] {
  const out: number[] = [];
  for (let o = 1; o < text.length; o++) {
    if (isSpaceCode(text.charCodeAt(o - 1)) && !isSpaceCode(text.charCodeAt(o))) out.push(o);
  }
  return out;
}

/** Largest index `i` with `sorted[i] <= value`, or -1. */
function floorIndex(sorted: ArrayLike<number>, value: number): number {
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

// ---------------------------------------------------------------------------
// Canonical_Pages (36.1, 36.2)
// ---------------------------------------------------------------------------

/** Allowed deviation of any Canonical_Page length from the mean (36.1). */
export const CANONICAL_TOLERANCE = 0.15;

/**
 * Splits `text` into exactly `pages` Canonical_Pages. Returns `pages + 1` offsets, from 0 to
 * `text.length`, strictly increasing when the text has at least `pages` words. Each inner
 * target `round(i * len / P)` moves to the nearest preceding word start; when that would not
 * be strictly increasing (or would leave too few word starts for the remaining pages) it is
 * clamped to the closest word start that keeps the sequence valid.
 */
export function canonicalise(text: string, pages: number): number[] {
  if (!Number.isInteger(pages) || pages < 1) {
    throw new RangeError(`canonicalise: page count must be a positive integer, got ${pages}`);
  }
  const len = text.length;
  const starts = wordStarts(text);
  const m = starts.length;
  if (m < pages - 1) {
    throw new RangeError(
      `canonicalise: ${pages} pages need ${pages - 1} inner word boundaries, the text has ${m}`
    );
  }
  const offsets: number[] = [0];
  let prev = -1;
  for (let i = 1; i < pages; i++) {
    const target = Math.round((i * len) / pages);
    let j = floorIndex(starts, target);
    if (j < prev + 1) j = prev + 1;
    const upper = m - pages + i;
    if (j > upper) j = upper;
    offsets.push(starts[j]);
    prev = j;
  }
  offsets.push(len);
  return offsets;
}

/** 1-based Canonical_Pages whose length is more than `tolerance` away from the mean. */
export function canonicalViolations(
  offsets: readonly number[],
  tolerance: number = CANONICAL_TOLERANCE
): number[] {
  const pages = offsets.length - 1;
  if (pages < 1) return [];
  const mean = (offsets[pages] - offsets[0]) / pages;
  const bad: number[] = [];
  for (let p = 1; p <= pages; p++) {
    const size = offsets[p] - offsets[p - 1];
    if (Math.abs(size - mean) > tolerance * mean) bad.push(p);
  }
  return bad;
}

/** The 1-based Canonical_Page holding `offset` (clamped into the book). */
export function locate(offsets: readonly number[], offset: number): number {
  const pages = offsets.length - 1;
  if (pages < 1) return 1;
  const i = floorIndex(offsets, offset);
  if (i < 0) return 1;
  return Math.min(i + 1, pages);
}

// ---------------------------------------------------------------------------
// Screen_Pages (36.3 to 36.6, 36.8)
// ---------------------------------------------------------------------------

/** Measures the rendered width of a single line of text in the current typeface and aids. */
export interface TextMeasurer {
  measureLine(text: string): number;
}

/**
 * The Reader_Screen text area and reading aids, in layout units. Mirrors `.page` in
 * `app.css`: `line-height: --rl` (as `lineHeight` = size × --rl), `p+p { text-indent: --ri;
 * margin-top: --rp }`. Letter and word spacing (`--rk`, `--rw`) belong to the measurer.
 */
export interface PageFit {
  width: number;
  height: number;
  lineHeight: number;
  /** Extra space above a paragraph that is not the first block on the page (`--rp`). */
  paragraphGap: number;
  /** First-line indent of a paragraph that is not the first block on the page (`--ri`). */
  indent: number;
  measurer: TextMeasurer;
}

/** `[start, end)` character range of one Screen_Page. */
export type PageRange = readonly [start: number, end: number];

export interface ScreenLine {
  start: number;
  /** End of the line's last word (exclusive); trailing whitespace is not drawn. */
  end: number;
  indent: number;
  /** Top of the line inside the text area. */
  top: number;
  paragraphStart: boolean;
}

/** Number of Screen_Pages kept paginated past the current page (36.8). */
export const PREFETCH_AHEAD = 3;

/** Float slack for height sums, so ten lines of 30.78 still fit 307.8. */
export const FIT_EPSILON = 1e-6;

interface WordIndex {
  starts: Int32Array;
  ends: Int32Array;
  /** 1 when the whitespace before the word holds a newline (or it is the first word). */
  para: Uint8Array;
  count: number;
}

function indexWords(text: string): WordIndex {
  const starts: number[] = [];
  const ends: number[] = [];
  const para: number[] = [];
  let sawBreak = true;
  let o = 0;
  const len = text.length;
  while (o < len) {
    const c = text.charCodeAt(o);
    if (isSpaceCode(c)) {
      if (c === 10) sawBreak = true;
      o++;
      continue;
    }
    const s = o;
    while (o < len && !isSpaceCode(text.charCodeAt(o))) o++;
    starts.push(s);
    ends.push(o);
    para.push(sawBreak ? 1 : 0);
    sawBreak = false;
  }
  return {
    starts: Int32Array.from(starts),
    ends: Int32Array.from(ends),
    para: Uint8Array.from(para),
    count: starts.length,
  };
}

/** Lazily paginated Screen_Pages for one text and one layout. */
export interface ScreenPager {
  readonly text: string;
  /** True once the last page has been laid out. */
  readonly complete: boolean;
  /** Pages laid out so far; with `complete` they partition the text. */
  ranges(): readonly PageRange[];
  /** Lays out pages through `pageIndex` (or to the end of the text). */
  ensure(pageIndex: number): void;
  /** Keeps `PREFETCH_AHEAD` pages ready past `current` (36.8). */
  prefetch(current: number): void;
  /** Lays out pages until `offset` is covered and returns that page's index (36.6). */
  pageAt(offset: number): number;
  /** Line layout of a laid-out page. */
  lines(pageIndex: number): ScreenLine[];
  /** Lays out the whole text. */
  all(): readonly PageRange[];
}

export function createScreenPager(text: string, fit: PageFit): ScreenPager {
  const words = indexWords(text);
  const { starts, ends, para, count } = words;
  const { width, height, lineHeight, paragraphGap, indent, measurer } = fit;
  const len = text.length;

  /** First word of each laid-out page. */
  const firstWords: number[] = [];
  const out: PageRange[] = [];
  let nextWord = 0;
  let complete = false;

  if (count === 0) {
    out.push([0, len]);
    firstWords.push(0);
    complete = true;
  }

  const lineEnd = (w: number, ind: number): number => {
    let k = w;
    while (
      k + 1 < count &&
      para[k + 1] === 0 &&
      measurer.measureLine(text.slice(starts[w], ends[k + 1])) + ind <= width
    ) {
      k++;
    }
    return k;
  };

  /** Walks one page from word `w`, calling `onLine` per line; returns the next page's word. */
  const walkPage = (w: number, onLine?: (line: ScreenLine) => void): number => {
    let used = 0;
    let first = true;
    while (w < count) {
      const opensParagraph = para[w] === 1;
      const gap = opensParagraph && !first ? paragraphGap : 0;
      if (!first && used + gap + lineHeight > height + FIT_EPSILON) break;
      const ind = opensParagraph && !first ? indent : 0;
      const k = lineEnd(w, ind);
      if (onLine) {
        onLine({ start: starts[w], end: ends[k], indent: ind, top: used + gap, paragraphStart: opensParagraph });
      }
      used += gap + lineHeight;
      w = k + 1;
      first = false;
    }
    return w;
  };

  const step = (): void => {
    if (complete) return;
    const w = nextWord;
    const next = walkPage(w);
    const start = out.length === 0 ? 0 : starts[w];
    const end = next < count ? starts[next] : len;
    out.push([start, end]);
    firstWords.push(w);
    nextWord = next;
    if (next >= count) complete = true;
  };

  const ensure = (pageIndex: number): void => {
    while (!complete && out.length <= pageIndex) step();
  };

  return {
    text,
    get complete() {
      return complete;
    },
    ranges: () => out,
    ensure,
    prefetch: (current) => ensure(current + PREFETCH_AHEAD),
    pageAt: (offset) => {
      if (out.length === 0) step();
      while (!complete && out[out.length - 1][1] <= offset) step();
      return pageContaining(out, offset);
    },
    lines: (pageIndex) => {
      ensure(pageIndex);
      if (pageIndex < 0 || pageIndex >= out.length || count === 0) return [];
      const lines: ScreenLine[] = [];
      walkPage(firstWords[pageIndex], (line) => lines.push(line));
      return lines;
    },
    all: () => {
      while (!complete) step();
      return out;
    },
  };
}

/** Paginates the whole text into Screen_Pages (36.3, 36.4, 36.5). */
export function screenPages(text: string, fit: PageFit): PageRange[] {
  return createScreenPager(text, fit).all().slice();
}

/** Index of the Screen_Page holding `offset` (clamped), or -1 when there are no pages (36.6). */
export function pageContaining(ranges: readonly PageRange[], offset: number): number {
  if (ranges.length === 0) return -1;
  let lo = 0;
  let hi = ranges.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ranges[mid][0] <= offset) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}
