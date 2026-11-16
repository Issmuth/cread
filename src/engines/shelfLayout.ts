/**
 * Shelf_Layout (Requirement 32): lays a shelf's books out on planks.
 *
 * Ported from `shelfOrder()` and `deal()` in design/app.js. Pure TypeScript with no
 * React, React Native or DOM imports.
 */
import type { BookMeta } from '../domain/books';

/** What the layout reads from a book: its spine words (`t`), author surname (`a`) and spine width (`w`). */
export type ShelfBook = Pick<BookMeta, 'key' | 't' | 'a' | 'w' | 'h'>;

/** `spines` stands the books on their spines; `covers` stands them face out. */
export type ShelfView = 'spines' | 'covers';

/** The sort orders, in the order the sort button cycles them (`SORTS` in app.js; `recent` there). */
export type ShelfSort = 'newest' | 'author' | 'title';
export const SHELF_SORTS: readonly ShelfSort[] = ['newest', 'author', 'title'];

/** One plank: the books standing on it, the pile lying flat at its end, whether its last standing book leans, and the room left. */
export interface ShelfRow<B extends ShelfBook = ShelfBook> {
  stand: B[];
  pile: B[];
  lean: boolean;
  free: number;
}

/** Fallback width of the bookcase when it has not been measured (`fullcase.clientWidth || 353`). */
export const SHELF_FALLBACK_WIDTH = 353;
/** The Niche's rim and padding, taken off the bookcase width to give the plank width. */
export const SHELF_RIM = 40;
/** Space between standing books. */
export const SPINE_GAP = 3;
/** Room a pile reserves: the length of a book lying flat. */
export const PILE_RESERVE = 164;
/** Room a leaning book reserves: the width of its tilt. */
export const LEAN_RESERVE = 24;
/** Books in a pile. */
export const PILE_SIZE = 3;
/** Left margins of the pile's books, bottom to top. */
export const PILE_MARGINS: readonly number[] = [0, 6, 2];
/** Covers per plank in Covers view. */
export const COVERS_PER_PLANK = 3;

/** A title without a leading "The " (`bare()` in app.js). */
export const bareTitle = (t: string): string => t.replace(/^The /, '');

/**
 * Orders a shelf. `books` is the shelf in finishing order, oldest first (as `CASE` is), so Newest is that list reversed.
 * Author sorts by surname, then by title ignoring a leading "The"; Title sorts by title ignoring a leading "The".
 * Returns a new array; the input is not changed.
 */
export function sortShelf<B extends ShelfBook>(books: readonly B[], sort: ShelfSort): B[] {
  const list = [...books];
  if (sort === 'newest') return list.reverse();
  if (sort === 'author') {
    return list.sort((p, q) => p.a.localeCompare(q.a) || bareTitle(p.t).localeCompare(bareTitle(q.t)));
  }
  return list.sort((p, q) => bareTitle(p.t).localeCompare(bareTitle(q.t)));
}

/** The plank width for a bookcase `caseWidth` wide (`W` in `deal()`). An unmeasured (0) width falls back to 353. */
export const plankWidth = (caseWidth: number): number => (caseWidth || SHELF_FALLBACK_WIDTH) - SHELF_RIM;

/**
 * Deals already-sorted books onto planks for a bookcase `caseWidth` wide.
 *
 * Spines view, plank r with `left` books still to place:
 * - where r % 3 === 1 and left > 6, reserve 164 and end the plank with a pile of the next 3 books;
 * - where r % 3 === 2 and left > 3, reserve 24 and lean the last standing book if more than 2 stand;
 * - stand books while width + 3 fits the room left, and report the room left as `free`.
 *
 * Covers view stands 3 books per plank with `free` 0.
 *
 * One addition to the prototype: where a plank with nothing reserved cannot stand its next book and no later
 * plank could either (the prototype loops forever there), that book stands anyway and `free` goes negative.
 * Wherever the prototype finishes, the result is the same.
 */
export function deal<B extends ShelfBook>(books: readonly B[], caseWidth: number, view: ShelfView): ShelfRow<B>[] {
  const rows: ShelfRow<B>[] = [];
  if (view === 'covers') {
    for (let i = 0; i < books.length; i += COVERS_PER_PLANK) {
      rows.push({ stand: books.slice(i, i + COVERS_PER_PLANK), pile: [], lean: false, free: 0 });
    }
    return rows;
  }
  const W = plankWidth(caseWidth);
  for (let i = 0, r = 0; i < books.length; r++) {
    const left = books.length - i;
    const pile = r % 3 === 1 && left > 6;
    const lean = r % 3 === 2 && left > 3;
    let room = W - (pile ? PILE_RESERVE : lean ? LEAN_RESERVE : 0);
    const row: ShelfRow<B> = { stand: [], pile: [], lean: false, free: 0 };
    while (i < books.length && books[i].w + SPINE_GAP <= room) {
      row.stand.push(books[i]);
      room -= books[i].w + SPINE_GAP;
      i++;
    }
    // Only a pile row (r % 3 === 1, left > 6) can move past a book no plank fits; anywhere else the prototype never ends.
    const stuck = row.stand.length === 0 && !pile && !lean && !(r % 3 === 0 && left > 6);
    if (stuck) {
      row.stand.push(books[i]);
      room -= books[i].w + SPINE_GAP;
      i++;
    }
    if (pile) {
      row.pile = books.slice(i, i + PILE_SIZE);
      i += PILE_SIZE;
    }
    row.lean = lean && row.stand.length > 2;
    row.free = room;
    rows.push(row);
  }
  return rows;
}
