/**
 * Search in the book (Requirement 39.4 to 39.7). Occurrences past the User's Furthest_Page
 * are only counted, never returned, so a search cannot spoil the book.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { Heading } from '../domain/bundledBook';
import { locate } from './pagination';

export interface SearchableBook {
  /** Reading text, `joinParagraphs(paragraphs)`. */
  text: string;
  /** Canonical_Page boundaries, length P + 1. */
  canonicalOffsets: readonly number[];
  /** Part and chapter headings sorted by offset. */
  headings: readonly Heading[];
}

export interface SearchSnippet {
  before: string;
  match: string;
  after: string;
  /** True when the snippet starts mid-sentence (the UI shows a leading "…"). */
  clippedStart: boolean;
  /** True when the snippet stops mid-sentence (the UI shows a trailing "…"). */
  clippedEnd: boolean;
}

export interface SearchPlace {
  part: Heading | null;
  /** 1-based count of parts up to this occurrence. */
  partNo: number | null;
  chapter: Heading | null;
  /** 1-based chapter number within the current part (or the book when it has no parts). */
  chapterNo: number | null;
}

export interface SearchHit {
  offset: number;
  length: number;
  /** 1-based Canonical_Page holding the first character of the match. */
  page: number;
  snippet: SearchSnippet;
  place: SearchPlace;
}

export interface SearchResult {
  query: string;
  furthest: number;
  /** Occurrences on Canonical_Pages 1..furthest, in book order (39.5). */
  hits: SearchHit[];
  /** Occurrences after the Furthest_Page; their text is never exposed (39.6). */
  lockedCount: number;
}

/** Characters of context kept before and after a match when no sentence edge is closer. */
export const SNIPPET_BEFORE = 60;
export const SNIPPET_AFTER = 80;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SPACE = /\s/;
const SENTENCE_END = /[.!?]/;
const CLOSERS = /["'\u201d\u2019)\]_]/;

function snippetAt(text: string, offset: number, end: number): SearchSnippet {
  const paraStart = text.lastIndexOf('\n', offset - 1) + 1;
  const nl = text.indexOf('\n', end);
  const paraEnd = nl < 0 ? text.length : nl;

  // Start: the beginning of the sentence, the paragraph, or a word start inside the window.
  const floor = Math.max(paraStart, offset - SNIPPET_BEFORE);
  let s = -1;
  for (let i = offset - 1; i > floor; i--) {
    if (SPACE.test(text[i]) && i > paraStart) {
      let j = i - 1;
      while (j > paraStart && CLOSERS.test(text[j])) j--;
      if (SENTENCE_END.test(text[j])) {
        s = i + 1;
        break;
      }
    }
  }
  let clippedStart = false;
  if (s < 0) {
    if (floor === paraStart) {
      s = paraStart;
    } else {
      s = floor;
      while (s < offset && !(SPACE.test(text[s - 1]) && !SPACE.test(text[s]))) s++;
      clippedStart = s > paraStart;
    }
  }
  while (s < offset && SPACE.test(text[s])) s++;

  // End: the end of the sentence, the paragraph, or a word end inside the window.
  const ceil = Math.min(paraEnd, end + SNIPPET_AFTER);
  let e = -1;
  for (let i = end; i < ceil; i++) {
    if (SENTENCE_END.test(text[i])) {
      let j = i + 1;
      while (j < paraEnd && CLOSERS.test(text[j])) j++;
      if (j >= paraEnd || SPACE.test(text[j])) {
        e = j;
        break;
      }
    }
  }
  let clippedEnd = false;
  if (e < 0) {
    if (ceil === paraEnd) {
      e = paraEnd;
    } else {
      e = ceil;
      while (e > end && !(!SPACE.test(text[e - 1]) && SPACE.test(text[e]))) e--;
      clippedEnd = true;
    }
  }
  return {
    before: text.slice(s, offset),
    match: text.slice(offset, end),
    after: text.slice(end, e).trimEnd(),
    clippedStart,
    clippedEnd,
  };
}

/**
 * Case-insensitive, non-overlapping search for `q` (trimmed) in the book. Occurrences on
 * Canonical_Pages up to `furthest` are returned with page, snippet and place; the rest are
 * counted in `lockedCount`. `hits.length + lockedCount` is every occurrence in the book (39.7).
 */
export function search(book: SearchableBook, q: string, furthest: number): SearchResult {
  const query = q.trim();
  const result: SearchResult = { query, furthest, hits: [], lockedCount: 0 };
  if (query.length === 0) return result;

  const { text, canonicalOffsets, headings } = book;
  const re = new RegExp(escapeRegExp(query), 'giu');
  let h = 0;
  let part: Heading | null = null;
  let partNo = 0;
  let chapter: Heading | null = null;
  let chapterNo = 0;

  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    const offset = m.index;
    const page = locate(canonicalOffsets, offset);
    if (page > furthest) {
      result.lockedCount++;
      continue;
    }
    while (h < headings.length && headings[h].offset <= offset) {
      const head = headings[h];
      if (head.level === 'part') {
        part = head;
        partNo++;
        chapter = null;
        chapterNo = 0;
      } else {
        chapter = head;
        chapterNo++;
      }
      h++;
    }
    const end = offset + m[0].length;
    result.hits.push({
      offset,
      length: m[0].length,
      page,
      snippet: snippetAt(text, offset, end),
      place: {
        part,
        partNo: part ? partNo : null,
        chapter,
        chapterNo: chapter ? chapterNo : null,
      },
    });
  }
  return result;
}
