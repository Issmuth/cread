/** The catalogue books of a list of races, by id, from the Query_Layer. */
import { useMemo } from 'react';

import type { BookId, CatalogueBook, Race } from '@/domain';
import { useBooks } from '@/query';

export function useRaceBooks(races: readonly Pick<Race, 'bookId'>[]): ReadonlyMap<BookId, CatalogueBook> {
  const ids = useMemo(() => [...new Set(races.map((r) => r.bookId))].sort(), [races]);
  const books = useBooks(ids, { enabled: ids.length > 0 });
  return useMemo(() => new Map((books.data ?? []).map((b) => [b.id, b])), [books.data]);
}
