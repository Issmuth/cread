/**
 * Seed_Data: the dictionary and the User's saved words.
 *
 * Sources:
 * - `WORDS`: design/app.js lines 152-157 (`const WORDS`: part of speech, definition, "On this page").
 * - Saved words: design/index.html lines 680-683 (#contents Words panel: garret, attendance and
 *   lodged on page 1 and scowl on page 2 of Crime and Punishment, each "due today") and lines
 *   828-830 (#words: "entail", Pride and Prejudice, page 12, not among the "4 due today").
 *
 * The four Crime and Punishment words were saved yesterday, so they are due today (46.1). "entail"
 * was saved on 11 April, the day Pride and Prejudice was borrowed, and known that day, so it is due
 * a week later (46.3).
 */
import type { DictionaryEntry, SavedWord } from '@/domain';
import { addDays } from '@/engines/calendarDay';
import type { SeedTime } from './seedTime';

/** design/app.js lines 152-157. */
export const WORDS: readonly DictionaryEntry[] = [
  {
    word: 'garret',
    pos: 'noun',
    definition: 'A small room right under the roof of a house, usually the cheapest one to rent.',
    context: 'his room is so small the narrator compares it to a cupboard.',
  },
  {
    word: 'lodged',
    pos: 'verb',
    definition: 'Lived in a rented room in someone else’s house.',
    context: 'he rents the garret from the landlady on the floor below.',
  },
  {
    word: 'attendance',
    pos: 'noun · older use',
    definition: 'Household service: cleaning, laundry and meals carried up.',
    context: 'it comes with the room, and it is part of what he owes for.',
  },
  {
    word: 'scowl',
    pos: 'verb',
    definition: 'To frown in an angry or bad-tempered way.',
    context: 'the fear of meeting his landlady is what makes him do it.',
  },
];

export function seedSavedWords(time: SeedTime): SavedWord[] {
  const yesterday = time.daysAgo(1);
  const crime = (word: string, page: number): SavedWord => ({
    word,
    bookId: 'crime',
    page,
    savedOn: yesterday,
    due: time.today,
  });
  const entailSaved = time.shift('2027-04-11');
  return [
    crime('garret', 1),
    crime('attendance', 1),
    crime('lodged', 1),
    crime('scowl', 2),
    { word: 'entail', bookId: 'pride', page: 12, savedOn: entailSaved, due: addDays(entailSaved, 7) },
  ];
}
