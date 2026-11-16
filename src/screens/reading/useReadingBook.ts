/**
 * The book a reading screen is about: its `book` route param, else the User's current book (27.4),
 * with its catalogue entry, the User's reading state, its Checkpoints and its running race.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import type { BookId, Race } from '@/domain';
import type { CheckpointMark } from '@/engines/readerLayout';
import { useBook, useBookCheckpoints, useRaces, useReadingState, useTodaySummary } from '@/query';

/** The `book` param of the current route, or the User's current book. */
export function useBookParam(): BookId | null {
  const params = useLocalSearchParams<{ book?: string }>();
  const today = useTodaySummary({ enabled: params.book === undefined });
  return params.book ?? today.data?.currentBookId ?? null;
}

const NO_BOOK = '';

/** The race of `bookId` the User is in and that has not finished (37.6, 39.1). */
export function raceOf(races: readonly Race[] | undefined, bookId: BookId | null, userInRace: (race: Race) => boolean): Race | null {
  if (races === undefined || bookId === null) return null;
  return races.find((r) => r.bookId === bookId && r.state === 'running' && userInRace(r)) ?? null;
}

/** The User's reader in a race: the one pictured with their own face. */
export const isUserReader = (race: Race) => race.readers.some((r) => r.reader.avatar.kind === 'self');

export function useReadingBook(bookId: BookId | null) {
  const enabled = bookId !== null;
  const id = bookId ?? NO_BOOK;
  const book = useBook(id, { enabled });
  const state = useReadingState(id, { enabled });
  const checkpoints = useBookCheckpoints(id, { enabled });
  const races = useRaces({ enabled });
  const race = raceOf(races.data, bookId, isUserReader);
  const marks = useMemo<CheckpointMark[]>(
    () => (checkpoints.data ?? []).map((c) => ({ id: c.checkpoint.id, page: c.checkpoint.page, passed: c.passed })),
    [checkpoints.data],
  );
  return { book, state, checkpoints, marks, race };
}
