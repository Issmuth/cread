/**
 * `spookyDress()` of spooky.js: which Shelf_Screen plank ends with the bookend and the skull (68.5).
 *
 *   const rows = $$('.niche', shelf), last = rows[rows.length - 1];
 *   if (last && !last.classList.contains('covers') && +last.dataset.free >= 134 && !$('.skull', last)) { ... }
 *
 * Only the last plank, only in Spines view, and only with 134 pt or more of its plank left free
 * (`free` of `deal()`). Pure: no React or React Native import.
 */
import type { ShelfRow, ShelfView } from './shelfLayout';

/** `+last.dataset.free >= 134`: the room the bookend and the skull take at a plank's end. */
export const BOOKEND_ROOM = 134;

/** Whether plank `index` of `rows` (dealt for `view`) ends with the bookend and the skull. */
export function plankEnded(rows: readonly Pick<ShelfRow, 'free'>[], index: number, view: ShelfView): boolean {
  if (view !== 'spines' || rows.length === 0 || index !== rows.length - 1) return false;
  return rows[index].free >= BOOKEND_ROOM;
}
