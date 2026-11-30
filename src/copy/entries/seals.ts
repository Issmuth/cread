/**
 * The Wax_Seals' names and rules, keyed by seal id (`SEAL` in src/data/mock/seed/seals.ts), for every
 * screen that names a seal: the Friend_Screen, Profile_Screen and Seals_Screen (55.1, 61.1, 62).
 * Names and rules are the Seals_Screen's buttons and `data-how` texts (design/index.html lines
 * 1530-1555), the same in both themes. "Gothic II" is only on a friend's card (app.js line 733), so
 * it has a name and no rule.
 */
import { defineCopy } from '../define';

export const seals = defineCopy({
  'seal.name.streak-7-days': { day: '7 days' },
  'seal.name.streak-30-days': { day: '30 days' },
  'seal.name.streak-100-days': { day: '100 days' },
  'seal.name.streak-a-year': { day: 'A year' },
  'seal.name.books-5': { day: '5 books' },
  'seal.name.books-gothic-1': { day: 'Gothic I' },
  'seal.name.books-gothic-2': { day: 'Gothic II' }, // app.js:733
  'seal.name.books-10': { day: '10 books' },
  'seal.name.books-25': { day: '25 books' },
  'seal.name.books-russian-novels-1': { day: 'Russian novels I' },
  'seal.name.books-short-reads-1': { day: 'Short reads I' },
  'seal.name.races-first-race': { day: 'First race' },
  'seal.name.races-3-won': { day: '3 races won' },
  'seal.name.races-ghost-racer': { day: 'Ghost racer' },
  'seal.name.races-photo-finish': { day: 'Photo finish' },
  'seal.name.races-gilt-league': { day: 'Top ten' },
  'seal.name.club-founder': { day: 'Club founder' },
  'seal.name.club-first-note': { day: 'First note' },
  'seal.name.club-kind-reader': { day: 'Kind reader' },
  'seal.name.club-by-the-calendar': { day: 'By the calendar' },
  'seal.name.words-50': { day: '50 words' },
  'seal.name.words-clean-run': { day: 'Clean run' },
  'seal.name.words-question-setter': { day: 'Question setter' },
  'seal.name.exchange-first': { day: 'First exchange' },
  'seal.name.exchange-well-travelled': { day: 'Well travelled' },

  'seal.rule.streak-7-days': { day: 'Read on seven days running.' },
  'seal.rule.streak-30-days': { day: 'Read on thirty days running. A freeze counts as a day.' },
  'seal.rule.streak-100-days': { day: 'Read on a hundred days running.' },
  'seal.rule.streak-a-year': { day: 'Keep one candle burning for 365 days.' },
  'seal.rule.books-5': { day: 'Finish five books.' },
  'seal.rule.books-gothic-1': { day: 'Finish three books from the Gothic drawer.' },
  'seal.rule.books-10': { day: 'Finish ten books.' },
  'seal.rule.books-25': { day: 'Finish twenty-five books.' },
  'seal.rule.books-russian-novels-1': { day: 'Finish three books from the Russian novels drawer.' },
  'seal.rule.books-short-reads-1': { day: 'Finish ten stories from the Short reads drawer.' },
  'seal.rule.races-first-race': { day: 'Reach the last page of a race.' },
  'seal.rule.races-3-won': { day: 'Come first in three races.' },
  'seal.rule.races-ghost-racer': { day: "Join a race late and beat the leader's ghost pace." },
  'seal.rule.races-photo-finish': { day: 'Win a race by fewer than ten pages.' },
  'seal.rule.races-gilt-league': { day: 'Finish a week in the top ten of the leaderboard.' },
  'seal.rule.club-founder': { day: 'Start a club that finishes a book.' },
  'seal.rule.club-first-note': { day: 'Leave a margin note that another reader opens.' },
  'seal.rule.club-kind-reader': { day: 'Give kudos fifty times.' },
  'seal.rule.club-by-the-calendar': { day: 'Finish a read-along on its last date.' },
  'seal.rule.words-50': { day: 'Keep fifty words through three reviews each.' },
  'seal.rule.words-clean-run': { day: 'Pass ten checkpoints in a row at the first try.' },
  'seal.rule.words-question-setter': { day: 'Set ten checkpoints that pass the check against the text.' },
  'seal.rule.exchange-first': { day: 'Swap a paper book and have both change hands.' },
  'seal.rule.exchange-well-travelled': { day: 'Send five paper books on to new readers.' },
});

type SealNameKey = Extract<keyof typeof seals, `seal.name.${string}`>;
type SealRuleKey = Extract<keyof typeof seals, `seal.rule.${string}`>;

/** The Copy_Table key of a seal's name, or undefined for a seal id with no entry. */
export function sealNameKey(id: string): SealNameKey | undefined {
  const key = `seal.name.${id}`;
  return Object.prototype.hasOwnProperty.call(seals, key) ? (key as SealNameKey) : undefined;
}

/** The Copy_Table key of a seal's rule, or undefined for a seal with none ("Gothic II"). */
export function sealRuleKey(id: string): SealRuleKey | undefined {
  const key = `seal.rule.${id}`;
  return Object.prototype.hasOwnProperty.call(seals, key) ? (key as SealRuleKey) : undefined;
}
