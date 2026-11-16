/**
 * WordRepo on the Mock_Backend (Requirements 38.1 to 38.4, 46).
 *
 * Due dates come from the Word_Scheduler on the Mock_Clock's today: a saved word is due the next
 * day (46.1), "Still learning" makes it due the next day (46.2) and "I know it" 7 days later (46.3).
 * Words are matched ignoring letter case and outer spaces.
 */
import type { BookId, DictionaryEntry, SavedWord, WordRating } from '@/domain';
import { nextDue } from '@/engines/wordScheduler';
import type { WordRepo } from '../../repositories';
import { fail, found, mutate, type MockContext } from '../context';
import { catalogueBook } from '../derive';
const key = (word: string): string => word.trim().toLowerCase();
const RATINGS: readonly Exclude<WordRating, 'saved'>[] = ['learning', 'known'];
export function createWordRepo(ctx: MockContext): WordRepo {
  return {
    async dictionary(): Promise<DictionaryEntry[]> {
      return ctx.store.get().dictionary;
    },
    async lookup(word: string): Promise<DictionaryEntry> {
      const wanted = key(word);
      return found(
        ctx.store.get().dictionary.find((e) => key(e.word) === wanted),
        `Dictionary entry "${word}"`
      );
    },
    async listSaved(): Promise<SavedWord[]> {
      return ctx.store.get().savedWords;
    },
    async save(word: string, bookId: BookId, page: number): Promise<SavedWord> {
      const wanted = key(word);
      if (wanted.length === 0) fail('invalid_input', 'No word to save');
      if (!Number.isInteger(page) || page < 1) fail('invalid_input', 'A word is saved from a page from 1');
      catalogueBook(ctx.store.get(), bookId);
      const today = ctx.clock.today();
      return mutate(ctx, (g) => {
        if (g.savedWords.some((w) => key(w.word) === wanted)) fail('conflict', `"${wanted}" is already saved`);
        const saved: SavedWord = { word: wanted, bookId, page, savedOn: today, due: nextDue('saved', today) };
        g.savedWords.push(saved);
        return saved;
      });
    },
    async remove(word: string): Promise<void> {
      const wanted = key(word);
      if (!ctx.store.get().savedWords.some((w) => key(w.word) === wanted)) return;
      await mutate(ctx, (g) => {
        g.savedWords = g.savedWords.filter((w) => key(w.word) !== wanted);
      });
    },
    async rate(word: string, rating: Exclude<WordRating, 'saved'>): Promise<SavedWord> {
      if (!RATINGS.includes(rating)) fail('invalid_input', 'Unknown rating');
      const wanted = key(word);
      const today = ctx.clock.today();
      return mutate(ctx, (g) => {
        const saved = found(
          g.savedWords.find((w) => key(w.word) === wanted),
          `Saved word "${word}"`
        );
        saved.due = nextDue(rating, today);
        return saved;
      });
    },
  };
}
