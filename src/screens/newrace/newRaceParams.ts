/**
 * The New_Race_Screen's route params: `book`, the race's book (the Book_Screen's "Start a race",
 * 48.5), and `readers`, the readers chosen when it opens (the Rematch's readers, 49.2, or the friend
 * of the Friend_Screen, 48.6), as reader ids joined by commas.
 *
 * Pure: no React or React Native import.
 */
import type { BookId, ReaderId } from '@/domain';
import type { ScreenParams } from '@/navigation/history';

export interface NewRaceParams {
  readonly book?: BookId;
  readonly readers?: readonly ReaderId[];
}

const SEPARATOR = ',';

export function newRaceParams({ book, readers }: NewRaceParams): ScreenParams {
  const out: Record<string, string> = {};
  if (book !== undefined) out.book = book;
  if (readers !== undefined && readers.length > 0) out.readers = readers.join(SEPARATOR);
  return out;
}

/** The reader ids of a `readers` param, without blanks or repeats. */
export function readersOf(param: string | undefined): ReaderId[] {
  if (param === undefined) return [];
  return [...new Set(param.split(SEPARATOR).map((id) => id.trim()).filter((id) => id.length > 0))];
}
