/**
 * Where the week's Hunt_Line sits in its book and whether the reader may hunt for it yet (user
 * review, 30 Nov: "the hunt should not be visible to them if they haven't reached that part").
 *
 * The line is hidden until the reader has read to the end of the chapter that holds it, so the
 * clue never points into pages ahead of them, and once open the hunt covers a whole chapter they
 * have read, not the page they just turned. Hunt_Mode opens at that chapter's start.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { Heading } from '../domain/bundledBook';
import type { HuntLine, WeeklyHunt } from '../domain/quests';
import { locate } from './pagination';
import type { ChapterSpan } from './readerLayout';

/** A place in the book as the Book_Search names it: part and chapter within the part. */
export interface BookPlace {
  /** 1-based count of parts up to the offset, or null in a book without parts. */
  readonly partNo: number | null;
  /** 1-based chapter within its part (or the book), or null before the first chapter. */
  readonly chapterNo: number | null;
}

/** The part and chapter holding `offset`, counted over `headings` (the book's body headings). */
export function placeAt(headings: readonly Heading[], offset: number): BookPlace {
  let partNo = 0;
  let chapterNo = 0;
  let inChapter = false;
  for (const h of headings) {
    if (h.offset > offset) break;
    if (h.level === 'part') {
      partNo++;
      chapterNo = 0;
      inChapter = false;
    } else {
      chapterNo++;
      inChapter = true;
    }
  }
  return { partNo: partNo > 0 ? partNo : null, chapterNo: inChapter ? chapterNo : null };
}

export interface HuntBook {
  readonly canonicalOffsets: readonly number[];
  readonly chapters: readonly ChapterSpan[];
  /** The book's body headings (`bodyHeadings`), for the place's name. */
  readonly headings: readonly Heading[];
}

export interface HuntReach {
  /** Whether the reader has read far enough for the hunt to show. */
  readonly reached: boolean;
  /** The Canonical_Page the reader must have read through. */
  readonly readTo: number;
  /** Where Hunt_Mode opens: the heading of the line's chapter. */
  readonly openAt: number;
  /** The line's chapter, named for the clue ("Part 1, chapter 1"). */
  readonly place: BookPlace;
}

/** The chapter holding `offset`, or null in a book whose spans do not cover it. */
export function chapterAt(chapters: readonly ChapterSpan[], offset: number): ChapterSpan | null {
  return chapters.find((c) => offset >= c.start && offset < c.end) ?? null;
}

/** Whether a Hunt_Line `[start, end)` is open to a reader whose Furthest_Page is `furthest`. */
export function huntReach(book: HuntBook, line: { readonly start: number; readonly end: number }, furthest: number): HuntReach {
  const pages = book.canonicalOffsets.length - 1;
  const chapter = chapterAt(book.chapters, line.start);
  const last = chapter === null ? Math.max(line.start, line.end - 1) : Math.max(chapter.start, chapter.end - 1);
  const readTo = Math.min(pages, Math.max(1, locate(book.canonicalOffsets, last)));
  // the chapter's heading, not its span start: the first chapter's span takes in the front matter
  const openAt = chapter === null ? line.start : (chapter.heading ?? chapter.start);
  return { reached: furthest >= readTo, readTo, openAt, place: placeAt(book.headings, line.start) };
}

/**
 * The furthest page a "Go to page" may reach: pages the reader has read (or is on), never past the
 * book's end. Jumping further would skip pages unread, past checkpoints and into spoilers.
 */
export function goToLimit(pages: number, furthest: number, current: number): number {
  return Math.max(1, Math.min(pages, Math.max(furthest, current)));
}

/**
 * The line to hunt next: the week's first line not found yet, in the hunt's order, or null once every
 * line is found (user review, 30 Nov: a found line must not stay the hunt until the next day).
 */
export function nextHuntLine(hunt: Pick<WeeklyHunt, 'lines'> | undefined): HuntLine | null {
  return hunt?.lines.find((l) => !l.found) ?? null;
}
