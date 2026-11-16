/**
 * Word_Scheduler (Requirement 46.1 to 46.4): when a saved word is next due for review.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { ISODate } from '../domain/time';
import type { WordRating } from '../domain/words';
import { addDays, daysBetween } from './calendarDay';

export type { WordRating };

/** Days from `today` to the next due date for each rating. */
export const DUE_AFTER_DAYS: Readonly<Record<WordRating, number>> = {
  saved: 1,
  learning: 1,
  known: 7,
};

/** The local calendar date on which the word is next due, given what happened on `today`. */
export function nextDue(rating: WordRating, today: ISODate): ISODate {
  return addDays(today, DUE_AFTER_DAYS[rating]);
}

/** True when a word due on `due` belongs in today's review pass (due today or earlier, 46.4). */
export function isDue(due: ISODate, today: ISODate): boolean {
  return daysBetween(due, today) >= 0;
}
