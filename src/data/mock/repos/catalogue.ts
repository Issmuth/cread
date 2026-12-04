/**
 * CatalogueRepo on the Mock_Backend (Requirements 25, 31, 33, 34, 57.2): the Catalogue_Books of
 * Seed_Data (`BOOKS`, `META`), the drawers, the "Borrowed before you" card and search.
 */
import type {
  BookDetail,
  BookId,
  BookShelfState,
  CatalogueBook,
  ContentVariant,
  DrawerId,
  FeaturedShelf,
  IndexCard,
} from '@/domain';
import { checkpointCount } from '@/engines/checkpoints';

import type { CatalogueRepo } from '../../repositories';
import { fail, type MockContext } from '../context';
import { DRAWER_BOOKS, FEATURED, FEATURED_THEME } from '../seed/library';
import { catalogueBook, readerSummary } from '../derive';
import type { MockGraph } from '../graph';

/** Shortest first: fewest pages, then fewest minutes; equal cards keep their order (33.1, 31.8). */
const shortestFirst = (cards: IndexCard[]): IndexCard[] =>
  cards
    .map((card, i) => ({ card, i }))
    .sort((a, b) => a.card.pages - b.card.pages || a.card.readMinutes - b.card.readMinutes || a.i - b.i)
    .map(({ card }) => card);

const indexCard = (b: CatalogueBook): IndexCard => ({
  title: b.title,
  author: b.author,
  year: b.year,
  pages: b.pages,
  readMinutes: b.readMinutes,
  checkpoints: checkpointCount(b.pages),
  bookId: b.id,
});

const fold = (s: string): string => s.trim().toLowerCase();

function matches(b: CatalogueBook, q: string): boolean {
  return fold(b.title).includes(q) || fold(b.author).includes(q);
}

function shelfState(g: MockGraph, id: BookId): BookShelfState {
  if (g.library.reading.includes(id)) {
    return { kind: 'reading', page: g.reading.find((r) => r.bookId === id)?.furthestPage ?? 0 };
  }
  const finished = [...g.library.finished].reverse().find((f) => f.bookId === id);
  if (finished) return { kind: 'finished', finishedOn: finished.finishedOn };
  if (g.library.upNext.day.includes(id) || g.library.upNext.night.includes(id)) return { kind: 'upNext' };
  return { kind: 'catalogue' };
}

export function createCatalogueRepo(ctx: MockContext): CatalogueRepo {
  return {
    async getBook(id: BookId): Promise<CatalogueBook> {
      return catalogueBook(ctx.store.get(), id);
    },

    async getBooks(ids: readonly BookId[]): Promise<CatalogueBook[]> {
      const g = ctx.store.get();
      return ids.map((id) => catalogueBook(g, id));
    },

    async getBookDetail(id: BookId): Promise<BookDetail> {
      const g = ctx.store.get();
      const book = catalogueBook(g, id);
      const borrowHistory = (g.borrowHistory[id] ?? []).map((r) => ({
        reader: readerSummary(g, r.readerId),
        date: r.date,
        outcome: r.outcome,
      }));
      return { book, state: shelfState(g, id), borrowHistory };
    },

    async firstBookOptions(variant: ContentVariant): Promise<CatalogueBook[]> {
      const g = ctx.store.get();
      return g.firstBooks[variant].map((id) => catalogueBook(g, id));
    },

    async featured(variant: ContentVariant): Promise<FeaturedShelf> {
      const g = ctx.store.get();
      return { theme: FEATURED_THEME[variant], books: FEATURED[variant].map((id) => catalogueBook(g, id)) };
    },

    async drawer(id: DrawerId, variant: ContentVariant): Promise<IndexCard[]> {
      const g = ctx.store.get();
      const seeded = g.drawers[id]?.[variant];
      if (seeded !== undefined) return shortestFirst([...seeded]);
      // the drawers the Prototype leaves unfilled hold their catalogue books, the same by day and night
      const ids = id === 'short' ? [] : DRAWER_BOOKS[id];
      return shortestFirst(g.catalogue.filter((b) => ids.includes(b.id)).map(indexCard));
    },

    async search(query: string): Promise<IndexCard[]> {
      const q = fold(query);
      if (q === '') fail('invalid_input', 'The search is empty');
      return shortestFirst(ctx.store.get().catalogue.filter((b) => matches(b, q)).map(indexCard));
    },

    async listAll(): Promise<CatalogueBook[]> {
      return [...ctx.store.get().catalogue].sort((p, q) => p.year - q.year || p.title.localeCompare(q.title) || p.id.localeCompare(q.id));
    },

    async bestMatch(query: string): Promise<CatalogueBook | null> {
      const q = fold(query);
      if (q === '') return null;
      const books = ctx.store.get().catalogue;
      // The catalogue holds no ISBNs, so a match is on the title, then the author.
      return (
        books.find((b) => fold(b.title) === q) ??
        books.find((b) => fold(b.title).startsWith(q)) ??
        books.find((b) => fold(b.title).includes(q)) ??
        books.find((b) => fold(b.author).includes(q)) ??
        null
      );
    },
  };
}
