/**
 * Seed_Data: the "year-on" Finished shelf (77.5).
 *
 * Source: design/app.js lines 356-360 (`const CASE`): the Finished shelf a year on, oldest first,
 * with the month each book was finished. All 36 entries in the Prototype's order.
 */
import type { FinishedBook } from '@/domain';
import type { CatalogueKey } from './books';
import type { SeedTime } from './seedTime';

/** `[book, 'YYYY-MM' finished]`, design/app.js lines 356-360. */
export const CASE: readonly (readonly [CatalogueKey, string])[] = [
  ['sleepyhollow', '2027-03'], ['timemachine', '2027-03'], ['jekyll', '2027-04'], ['carol', '2027-04'], ['wallpaper', '2027-04'], ['mummy', '2027-05'], ['amontillado', '2027-05'],
  ['crime', '2027-06'], ['reddeath', '2027-06'], ['pride', '2027-07'], ['callwild', '2027-07'], ['treasure', '2027-08'], ['kidnapped', '2027-08'], ['peterpan', '2027-08'], ['emma', '2027-09'],
  ['sherlock', '2027-09'], ['frankenstein', '2027-10'], ['usher', '2027-10'], ['carmilla', '2027-10'], ['vampyre', '2027-10'], ['dracula', '2027-11'], ['hound', '2027-11'],
  ['littlewomen', '2027-12'], ['oz', '2027-12'], ['janeeyre', '2027-12'], ['moonstone', '2028-01'], ['womanwhite', '2028-01'], ['annakarenina', '2028-02'], ['dubliners', '2028-02'],
  ['heartdark', '2028-03'], ['moreau', '2028-03'], ['invisible', '2028-03'], ['eightydays', '2028-03'], ['gatsby', '2028-04'], ['northanger', '2028-04'], ['junglebook', '2028-04'],
];

/**
 * The year-on Finished shelf, oldest first. Each book is finished on the 1st of its `CASE` month,
 * the month moved by as many months as the Mock_Clock is from April 2027, so the shelf plates read
 * "Mar 2027" to "Apr 2028" on the pinned clock.
 */
export function yearOnFinished(time: SeedTime): FinishedBook[] {
  return CASE.map(([bookId, month]) => ({ bookId, finishedOn: time.shiftMonth(month) }));
}
