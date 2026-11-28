/**
 * A Bundled_Book's reading text with what the reading screens derive from it (35.1, 36.1, 17.5):
 * paragraph starts, the heading set, the chapter spans and the Canonical_Page offsets.
 *
 * The large JSON is required and joined after the screen's first frame (`whenIdle`), off
 * the render path, and cached for every reading screen.
 */
import { useEffect, useState } from 'react';

import { isBundledBookId, loadBundledBook } from '@/books';
import { remoteBookLoader } from '@/books/remote';
import { PARAGRAPH_SEPARATOR, type BookId, type BundledBook, type Heading } from '@/domain/bundledBook';
import { chapterSpans, type ChapterSpan } from '@/engines/readerLayout';
import { paragraphOffsets } from '@/engines/textPipeline';

import { whenIdle } from './idle';

export interface ReaderBook {
  readonly id: BookId;
  readonly text: string;
  readonly canonicalOffsets: readonly number[];
  /** Canonical_Pages, P. */
  readonly pages: number;
  readonly headings: readonly Heading[];
  readonly paragraphStarts: readonly number[];
  readonly headingOffsets: ReadonlySet<number>;
  readonly chapters: readonly ChapterSpan[];
}

const cache = new Map<BookId, ReaderBook>();

/** The derived book, built once per book. Null for a book with no bundled text that is not loaded yet. */
export function readerBookOf(id: BookId): ReaderBook | null {
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  if (!isBundledBookId(id)) return null;
  return built(id, loadBundledBook(id));
}

/** A book the app does not bundle, downloaded from the Cread_API or read from the phone (task 16.3). */
async function loadReaderBook(id: BookId): Promise<ReaderBook | null> {
  const bundled = readerBookOf(id);
  if (bundled !== null) return bundled;
  const book = await remoteBookLoader()?.(id);
  return book == null ? null : built(id, book);
}

function built(id: BookId, book: BundledBook): ReaderBook {
  const text = book.paragraphs.join(PARAGRAPH_SEPARATOR);
  const paragraphStarts = paragraphOffsets(book.paragraphs);
  const made: ReaderBook = {
    id,
    text,
    canonicalOffsets: book.canonicalOffsets,
    pages: book.canonicalOffsets.length - 1,
    headings: book.headings,
    paragraphStarts,
    headingOffsets: new Set(book.headings.map((h) => h.offset)),
    chapters: chapterSpans(text.length, book.headings, paragraphStarts),
  };
  cache.set(id, made);
  return made;
}

/** The book once loaded; null while loading, without a book, or for a book with no bundled text. */
export function useReaderBook(id: BookId | null): ReaderBook | null {
  const [loaded, setLoaded] = useState<ReaderBook | null>(null);
  useEffect(() => {
    if (id === null || cache.has(id)) return;
    let live = true;
    const cancel = whenIdle(() => {
      void loadReaderBook(id).then((book) => {
        if (live) setLoaded(book);
      });
    });
    return () => {
      live = false;
      cancel();
    };
  }, [id]);
  if (id === null) return null;
  return cache.get(id) ?? (loaded !== null && loaded.id === id ? loaded : null);
}
