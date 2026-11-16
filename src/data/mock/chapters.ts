/**
 * Chapters from Canonical_Pages for the mock repositories: the page each chapter starts on and the
 * chapter that holds a page. Only Bundled_Books have chapters; other books read as chapter 1.
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import type { BookId } from '@/domain';
import { locate } from '@/engines/pagination';
const startsCache = new Map<BookId, readonly number[]>();
/** The Canonical_Page each chapter starts on, in order; empty for a book with no chapters. */
export function chapterStarts(bookId: BookId): readonly number[] {
  const cached = startsCache.get(bookId);
  if (cached) return cached;
  let starts: number[] = [];
  if (isBundledBookId(bookId)) {
    const book = loadBundledBook(bookId);
    starts = book.headings.filter((h) => h.level === 'chapter').map((h) => locate(book.canonicalOffsets, h.offset));
  }
  startsCache.set(bookId, starts);
  return starts;
}
/** The 1-based chapter holding the page: the last chapter starting on or before it (1 at the least). */
export function chapterOf(bookId: BookId, page: number): number {
  const started = chapterStarts(bookId).filter((start) => start <= page).length;
  return Math.max(1, started);
}
