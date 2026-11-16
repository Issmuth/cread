/**
 * The Screen_Pages of one book in one layout (36.3 to 36.6, 36.8). Each chapter is paginated on its
 * own, so a chapter always opens on a fresh Screen_Page (17.5), lazily and only as far as needed.
 * The set is cached by `(bookId, layoutKey)`: a change of reading aids or screen size makes a new set.
 */
import { createScreenPager, PREFETCH_AHEAD, type ScreenLine, type ScreenPager } from '@/engines/pagination';
import { chapterIndexAt } from '@/engines/readerLayout';

import type { ReaderBook } from '../../reading/useReaderBook';
import type { ReaderFit } from './usePageFit';

export interface ShownPage {
  /** Index into `book.chapters`. */
  readonly chapter: number;
  /** Index of the Screen_Page inside its chapter. */
  readonly index: number;
  /** `[start, end)` in the reading text. */
  readonly start: number;
  readonly end: number;
  /** The page's lines, with offsets in the reading text. */
  readonly lines: readonly ScreenLine[];
  readonly lastOfChapter: boolean;
}

export interface PagerSet {
  readonly key: string;
  pageFor(offset: number): ShownPage;
  next(page: ShownPage): ShownPage | null;
  previous(page: ShownPage): ShownPage | null;
  /** Lays out `PREFETCH_AHEAD` pages past `page`, crossing into the next chapter (36.8). */
  prefetch(page: ShownPage): void;
}

function createPagerSet(book: ReaderBook, fit: ReaderFit): PagerSet {
  const pagers = new Map<number, ScreenPager>();
  const pagerOf = (chapter: number): ScreenPager => {
    let pager = pagers.get(chapter);
    if (pager === undefined) {
      const span = book.chapters[chapter];
      pager = createScreenPager(book.text.slice(span.start, span.end), fit);
      pagers.set(chapter, pager);
    }
    return pager;
  };
  const pageAt = (chapter: number, index: number): ShownPage => {
    const pager = pagerOf(chapter);
    const base = book.chapters[chapter].start;
    pager.ensure(index + 1);
    const ranges = pager.ranges();
    const i = Math.min(index, ranges.length - 1);
    const [start, end] = ranges[i];
    const lines = pager.lines(i).map((line) => ({ ...line, start: line.start + base, end: line.end + base }));
    return {
      chapter,
      index: i,
      start: start + base,
      end: end + base,
      lines,
      lastOfChapter: pager.complete && ranges.length === i + 1,
    };
  };
  return {
    key: `${book.id}|${fit.layoutKey}`,
    pageFor(offset) {
      const chapter = chapterIndexAt(book.chapters, offset);
      const pager = pagerOf(chapter);
      return pageAt(chapter, pager.pageAt(offset - book.chapters[chapter].start));
    },
    next(page) {
      if (!page.lastOfChapter) return pageAt(page.chapter, page.index + 1);
      return page.chapter + 1 < book.chapters.length ? pageAt(page.chapter + 1, 0) : null;
    },
    previous(page) {
      if (page.index > 0) return pageAt(page.chapter, page.index - 1);
      if (page.chapter === 0) return null;
      const before = pagerOf(page.chapter - 1);
      return pageAt(page.chapter - 1, before.all().length - 1);
    },
    prefetch(page) {
      const pager = pagerOf(page.chapter);
      pager.prefetch(page.index);
      const left = pager.ranges().length - 1 - page.index;
      if (pager.complete && left < PREFETCH_AHEAD && page.chapter + 1 < book.chapters.length) {
        pagerOf(page.chapter + 1).ensure(PREFETCH_AHEAD - left - 1);
      }
    },
  };
}

let cached: PagerSet | null = null;

/** The set for this book and layout, kept while the same layout stays in use. */
export function pagerSetFor(book: ReaderBook, fit: ReaderFit): PagerSet {
  const key = `${book.id}|${fit.layoutKey}`;
  if (cached === null || cached.key !== key) cached = createPagerSet(book, fit);
  return cached;
}
