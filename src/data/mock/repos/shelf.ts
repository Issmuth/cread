/**
 * ShelfRepo on the Mock_Backend (Requirements 25.7, 31, 32, 33.4, 45.9): the User's Reading,
 * Finished and Up next shelves. Up next is a Content_Variant with a day list and a night list (5.6).
 */
import type { BookId, ContentVariant, FinishedBook, Library } from '@/domain';

import type { ShelfRepo } from '../../repositories';
import { mutate, type MockContext } from '../context';
import { catalogueBook } from '../derive';
import type { MockGraph } from '../graph';

/** The shelves; the changes return the day Up next, and screens refetch `getLibrary` for the night one. */
const libraryOf = (g: MockGraph, variant: ContentVariant): Library => ({
  reading: g.library.reading,
  finished: g.library.finished,
  upNext: g.library.upNext[variant],
});

export function createShelfRepo(ctx: MockContext): ShelfRepo {
  return {
    async getLibrary(variant: ContentVariant): Promise<Library> {
      return libraryOf(ctx.store.get(), variant);
    },

    async addToReading(bookId: BookId): Promise<Library> {
      await mutate(ctx, (g) => {
        catalogueBook(g, bookId);
        // A new book goes first, as the shelf is most recently read first (27.6); Finished keeps it (25.7).
        if (!g.library.reading.includes(bookId)) g.library.reading.unshift(bookId);
        // a book started is no longer waiting: it leaves Up next, day and night (UI review, 30 Nov)
        g.library.upNext = {
          day: g.library.upNext.day.filter((id) => id !== bookId),
          night: g.library.upNext.night.filter((id) => id !== bookId),
        };
        if (!g.reading.some((r) => r.bookId === bookId)) g.reading.push({ bookId, furthestPage: 0, positionOffset: 0 });
        g.borrowedOn[bookId] ??= ctx.clock.today();
      });
      return libraryOf(ctx.store.get(), 'day');
    },

    async addToUpNext(bookId: BookId): Promise<Library> {
      await mutate(ctx, (g) => {
        catalogueBook(g, bookId);
        for (const variant of ['day', 'night'] as const) {
          const list = g.library.upNext[variant];
          if (!list.includes(bookId)) list.push(bookId);
        }
      });
      return libraryOf(ctx.store.get(), 'day');
    },

    async removeFromUpNext(bookId: BookId): Promise<Library> {
      await mutate(ctx, (g) => {
        catalogueBook(g, bookId);
        for (const variant of ['day', 'night'] as const) {
          g.library.upNext[variant] = g.library.upNext[variant].filter((id) => id !== bookId);
        }
      });
      return libraryOf(ctx.store.get(), 'day');
    },

    async markFinished(bookId: BookId): Promise<FinishedBook> {
      const finishedOn = ctx.clock.today();
      return mutate(ctx, (g) => {
        catalogueBook(g, bookId);
        g.library.reading = g.library.reading.filter((id) => id !== bookId);
        const entry: FinishedBook = { bookId, finishedOn };
        g.library.finished = [...g.library.finished.filter((f) => f.bookId !== bookId), entry];
        const state = g.reading.find((r) => r.bookId === bookId);
        if (state) state.finishedOn = finishedOn;
        else g.reading.push({ bookId, furthestPage: 0, positionOffset: 0, finishedOn });
        return entry;
      });
    },
  };
}
