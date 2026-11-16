/** The dictionary and saved words (Requirements 38.1 to 38.4, 46). */
import type { BookId } from './bundledBook';
import type { ISODate } from './time';

/** One entry of the dictionary repository (`WORDS` in app.js). */
export interface DictionaryEntry {
  word: string;
  /** Part of speech, e.g. 'noun'. */
  pos: string;
  definition: string;
  /** The "On this page:" line. */
  context: string;
}

/**
 * What happened to a word on a day:
 * - `saved`: the User saved it from the Dictionary_Sheet (46.1);
 * - `learning`: the User answered "Still learning" (46.2);
 * - `known`: the User answered "I know it" (46.3).
 */
export type WordRating = 'saved' | 'learning' | 'known';

/** A word saved for review with where it was found and when it is next due. */
export interface SavedWord {
  word: string;
  bookId: BookId;
  page: number;
  savedOn: ISODate;
  due: ISODate;
}
