/**
 * Seed_Data: margin notes and the Note_Screen's opening drafts.
 *
 * Sources:
 * - Night Shift's Dracula notes: design/index.html lines 1023-1025 (#club "Margin notes": Irisftw
 *   ch. 5 p. 61 with 4 kudos, PixelPioneer ch. 6 p. 74 with 2 kudos, "5 notes wait in chapter 7").
 * - Crime and Punishment notes: design/index.html lines 671-675 (#contents Notes panel: Irisftw
 *   page 1, You page 34, PixelPioneer page 61, "8 notes wait past page 112") and line 568 (#reader
 *   `.gnote`, Irisftw's note in full).
 * - Drafts: design/app.js lines 565-569 (`const NOTES`).
 *
 * The Prototype counts the notes that wait past the User's page but never shows them. They are
 * seeded so every note is counted once (51.7): the 5 in Dracula's chapter 7 (pages 85 to 99) by
 * Irisftw and Ishmael_at_sea, who have read that far, and the 8 past page 112 of Crime and
 * Punishment by Irisftw, the only reader past it. Their text is empty because the Prototype gives none.
 */
import type { NoteDraftRecord, NoteRecord } from '../graph';
import { R, USER_ID } from './readers';
import type { SeedTime } from './seedTime';

const none = { count: 0, given: false } as const;

export function seedNotes(time: SeedTime): NoteRecord[] {
  const chapter7: readonly (readonly [author: string, page: number])[] = [
    [R.ishmael, 85],
    [R.ishmael, 85],
    [R.iris, 88],
    [R.iris, 92],
    [R.iris, 96],
  ];
  const waitingDracula = chapter7.map(([author, page], i): NoteRecord => ({
    id: `note-dracula-ch7-${i + 1}`,
    bookId: 'dracula',
    page,
    author,
    audience: 'club',
    text: '',
    createdAt: time.hoursAgo(30 + i),
    kudos: { ...none },
  }));
  const waitingCrime = [116, 121, 126, 131, 136, 141, 146, 151].map((page, i): NoteRecord => ({
    id: `note-crime-past-${i + 1}`,
    bookId: 'crime',
    page,
    author: R.iris,
    audience: 'race',
    text: '',
    createdAt: time.hoursAgo(40 + i),
    kudos: { ...none },
  }));
  return [
    {
      id: 'note-dracula-iris-61',
      bookId: 'dracula',
      page: 61,
      author: R.iris,
      audience: 'club',
      text: "Lucy gets three proposals in one day and apologises for it. Mina's replies are the dry ones.",
      createdAt: time.hoursAgo(4 * 24),
      kudos: { count: 4, given: false },
    },
    {
      id: 'note-dracula-pixel-74',
      bookId: 'dracula',
      page: 74,
      author: R.pixel,
      audience: 'club',
      text: "The old sailor's graveyard speech reads like a joke. I do not trust it to stay one.",
      createdAt: time.hoursAgo(3 * 24),
      kudos: { count: 2, given: false },
    },
    ...waitingDracula,
    {
      id: 'note-crime-iris-1',
      bookId: 'crime',
      page: 1,
      author: R.iris,
      audience: 'race',
      text: 'We learn about the rent before we learn his name. Watch what he owes people.',
      createdAt: time.hoursAgo(12 * 24),
      kudos: { ...none },
    },
    {
      id: 'note-crime-you-34',
      bookId: 'crime',
      page: 34,
      author: USER_ID,
      audience: 'race',
      text: 'He counts the steps to her door. 730.',
      createdAt: time.hoursAgo(9 * 24),
      kudos: { ...none },
    },
    {
      id: 'note-crime-pixel-61',
      bookId: 'crime',
      page: 61,
      author: R.pixel,
      audience: 'race',
      text: 'The letter from his mother is the cruellest page so far.',
      createdAt: time.hoursAgo(5 * 24),
      kudos: { ...none },
    },
    ...waitingCrime,
  ];
}

/** design/app.js lines 565-569: the club (`dracula`), book (`crime`) and last-page (`end`) drafts. */
export const NOTE_DRAFTS: Record<'club' | 'book' | 'lastPage', NoteDraftRecord> = {
  club: {
    bookId: 'dracula',
    page: 78,
    quote: '…the man must have tied up his own hands, fastening the knots with his teeth.',
    text: "The ship's log gets calmer the worse things are. That is what frightens me.",
  },
  book: {
    bookId: 'crime',
    page: 112,
    quote: 'His garret was under the roof of a high, five-storied house and was more like a cupboard than a room.',
    text: 'He is hiding in a room that is too small to stand up in. Of course he cannot think straight.',
  },
  lastPage: {
    bookId: 'crime',
    lastPage: true,
    quote: 'That might be the subject of a new story, but our present story is ended.',
    text: 'Six hundred pages of fever and it ends on a promise. I was not ready for it to be kind.',
  },
};
