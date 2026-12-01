/**
 * Whether the week's Hunt_Line is open to the User yet (`huntReach`): read from its book and the
 * User's Furthest_Page in it. `undefined` while either is loading, null without a line.
 */
import { useMemo } from 'react';

import type { HuntLine } from '@/domain';
import { huntReach, type HuntReach } from '@/engines/hunt';
import { bodyHeadings } from '@/engines/readerLayout';
import { useReadingState } from '@/query';

import { useReaderBook } from './useReaderBook';

export function useHuntReach(line: HuntLine | null): HuntReach | null | undefined {
  const bookId = line?.bookId ?? null;
  const book = useReaderBook(bookId);
  const state = useReadingState(bookId ?? '', { enabled: bookId !== null });
  // a book never opened has no reading state: nothing of it is read
  const furthest = state.data?.furthestPage ?? (state.isError ? 0 : undefined);
  const headings = useMemo(() => (book === null ? [] : bodyHeadings(book.headings)), [book]);
  return useMemo(() => {
    if (line === null) return null;
    if (book === null || furthest === undefined) return undefined;
    return huntReach({ canonicalOffsets: book.canonicalOffsets, chapters: book.chapters, headings }, line, furthest);
  }, [line, book, furthest, headings]);
}
