import type { BookId, DictionaryEntry, SavedWord, WordRating } from '@/domain';

/** The dictionary and saved words (Requirements 38.1 to 38.4, 46). */
export interface WordRepo {
  /** Every dictionary entry, so the Reader_Screen can mark the words that have one (38.1). */
  dictionary(): Promise<DictionaryEntry[]>;
  /** Rejects `not_found` for a word with no entry. */
  lookup(word: string): Promise<DictionaryEntry>;
  listSaved(): Promise<SavedWord[]>;
  /** "Save word for review", due the next day (38.4, 46.1). Rejects `conflict` when the word is saved. */
  save(word: string, bookId: BookId, page: number): Promise<SavedWord>;
  /** The second press on "Save word for review" (38.4). */
  remove(word: string): Promise<void>;
  /** "Still learning" or "I know it" (46.2, 46.3). Rejects `not_found` for a word not saved. */
  rate(word: string, rating: Exclude<WordRating, 'saved'>): Promise<SavedWord>;
}
