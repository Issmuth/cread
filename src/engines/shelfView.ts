/**
 * The Shelf_Screen's shelf as `shelfOrder()`, `deal()` and `plate()` in design/app.js see it
 * (Requirement 32): each book with its spine words, surname, width and finish date, the plank plates,
 * and the `shelve` animation delays.
 *
 *   const list=CASE.map(([k,d])=>({k,d,...BOOKS[k]}))
 *   rows.forEach((row,r)=>{ let i=r*3; row.stand.forEach(..., e.style.setProperty('--i',i++)); pile: '--i',i++ })
 *   .bookcase.full .niche>*{animation:shelve .42s cubic-bezier(.2,.8,.3,1) backwards;animation-delay:calc(var(--i,0)*24ms)}
 *
 * Pure: no React or React Native import.
 */
import type { CatalogueBook } from '../domain/books';

import { shelfPlateRange, type ShelfSort as PlateSort } from './format';
import type { ShelfBook, ShelfRow, ShelfSort } from './shelfLayout';

/** A book on the Shelf_Screen: the layout's fields plus the catalogue book and its finish date. */
export interface ShelvedBook extends ShelfBook {
  readonly book: CatalogueBook;
  /** 'YYYY-MM-DD' the book was finished; absent on the Up next shelf. */
  readonly d?: string;
}

/** The shelf's books in shelf order (oldest first, as `CASE`), with the finish date of each where known. */
export function shelvedBooks(books: readonly CatalogueBook[], finishedOn?: readonly string[]): ShelvedBook[] {
  return books.map((book, i) => ({
    key: book.id,
    t: book.spine.title,
    a: book.surname,
    w: book.spine.w,
    h: book.spine.h,
    book,
    ...(finishedOn?.[i] !== undefined ? { d: finishedOn[i] } : {}),
  }));
}

/** `SORTS[shelfBy][0]` of app.js for each sort order. */
const PLATE_SORT: Readonly<Record<ShelfSort, PlateSort>> = { newest: 'recent', author: 'author', title: 'title' };

/**
 * The Brass_Plate of one plank (`plate([...row.stand, ...row.pile])`), or `null` where the Newest
 * plate has no finish months to name (the Up next shelf).
 */
export function plankPlate(row: ShelfRow<ShelvedBook>, sort: ShelfSort): string | null {
  const books = [...row.stand, ...row.pile];
  if (books.length === 0) return null;
  if (sort === 'newest' && books.some((b) => b.d === undefined)) return null;
  return shelfPlateRange(
    books.map((b) => ({ t: b.t, a: b.a, d: b.d ?? '' })),
    PLATE_SORT[sort],
  );
}

/** `.bookcase.full .niche>*`: 0.42 s per book. */
export const SHELVE_MS = 420;
/** `animation-delay: calc(var(--i, 0) * 24ms)`. */
export const SHELVE_STEP_MS = 24;
/** `@keyframes shelve { from { opacity: 0; translate: 0 -14px } }`. */
export const SHELVE_DROP = -14;
/** `cubic-bezier(.2,.8,.3,1)`. */
export const SHELVE_EASE: readonly [number, number, number, number] = [0.2, 0.8, 0.3, 1];

/** `--i` of the `k`-th object of plank `r` (`let i = r * 3`, then one per standing book and one for the pile). */
export const shelveIndex = (r: number, k: number): number => r * 3 + k;

/** The delay before the `k`-th object of plank `r` drops onto it. */
export const shelveDelay = (r: number, k: number): number => shelveIndex(r, k) * SHELVE_STEP_MS;
