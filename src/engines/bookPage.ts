/**
 * The Book_Screen's numbers and state (Requirement 34), as `showBook()` in design/app.js:
 *
 *   pages+' pages · about '+Math.max(1,Math.round(pages/45))+(pages<68?' hour':' hours')
 *   Math.max(1,Math.round(pages/20))+(pages<30?' checkpoint':' checkpoints, one every 20 pages')
 *   pct=at?Math.round(at/pages*100):done?100:0;  bar.hidden=!at&&!done
 *   label=at?daily parts : UPNEXT?off up next : done?share my card : add to up next
 *
 * Pure: no React or React Native import.
 */
import type { BookShelfState } from '../domain/books';

import { checkpointCount } from './checkpoints';

/** About how many hours a book of `pages` Canonical_Pages takes: P / 45 rounded, at least 1 (34.2). */
export const bookHours = (pages: number): number => Math.max(1, Math.round(pages / 45));

/** The checkpoint line is singular below 30 pages (34.2). */
export const singleCheckpointLine = (pages: number): boolean => pages < 30;

/** The main button: "Continue at page {p}", "Read it again" or "Start reading" (34.3 to 34.6). */
export type BookMainAction = 'continue' | 'again' | 'start';

/** The second button of the twin row (34.3 to 34.6). */
/** The second button: Contents while reading (Daily parts moved to its own switch, UI review). */
export type BookSideAction = 'contents' | 'shareCard' | 'offUpNext' | 'addUpNext';

export interface BookPageView {
  /** The progress bar's fill in whole percent, or `null` when the bar is hidden. */
  readonly pct: number | null;
  readonly main: BookMainAction;
  readonly side: BookSideAction;
  readonly checkpoints: number;
  readonly hours: number;
}

export function bookPageView(state: BookShelfState, pages: number): BookPageView {
  const base = { checkpoints: checkpointCount(pages), hours: bookHours(pages) };
  switch (state.kind) {
    case 'reading':
      return { ...base, pct: Math.round((state.page / pages) * 100), main: 'continue', side: 'contents' };
    case 'finished':
      return { ...base, pct: 100, main: 'again', side: 'shareCard' };
    case 'upNext':
      return { ...base, pct: null, main: 'start', side: 'offUpNext' };
    default:
      return { ...base, pct: null, main: 'start', side: 'addUpNext' };
  }
}
