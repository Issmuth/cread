/**
 * Seed_Data: the User's shelves and reading, the First book options, the catalogue drawers and the
 * "Borrowed before you" card.
 *
 * Sources:
 * - Reading, Finished and Up next: design/app.js line 688 (`READING`, `FINISHED`, `UPNEXT`) and the
 *   Library_Screen niches, design/index.html lines 452 (`.only-day` Up next) and 453 (`.only-night`).
 * - Finish dates: the months of `CASE` (design/app.js line 356) and the Time Machine race, finished
 *   "31 Mar" (design/index.html line 942).
 * - Dracula at page 78: design/app.js line 566 (`NOTES.dracula`, "where you are now").
 * - Today's 8 pages and April's 212: design/index.html lines 261 (Goal_Ring "8/20") and 398
 *   ("212/300" in the April seal quest).
 * - First book: design/index.html lines 217-226.
 * - Drawers: design/index.html lines 504-513 (Short reads by day, Ghost stories at night).
 * - Borrow history: design/index.html lines 537-539 (#book, Pride and Prejudice).
 * - Other_Readers' pages: design/app.js lines 731-740 (`FRIENDS[*].now`), the race standings
 *   (design/index.html lines 864-867) and the Members_Screen chapters (lines 1067-1072); a
 *   member's page is the first page of the chapter the Prototype names, or the page of the note
 *   they left when that is later.
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import type {
    BookId,
    ContentVariant,
    DrawerId,
    IndexCard,
    ISODate,
    PageTurnLog,
    ReaderId,
    ReadingState,
} from '@/domain';
import type { ActiveMinutesRecord, BorrowRecordSeed, LibraryRecord } from '../graph';
import { META, type CatalogueKey } from './books';
import { R, USER_ID } from './readers';
import type { SeedTime } from './seedTime';

/** design/app.js line 688. */
export const READING: Readonly<Partial<Record<CatalogueKey, number>>> = { crime: 112, mummy: 160, pride: 14 };
export const FINISHED = ['sleepyhollow', 'timemachine', 'jekyll', 'carol', 'wallpaper'] as const satisfies readonly CatalogueKey[];

/** The book of Night Shift, the User's club. */
const CLUB_BOOK: CatalogueKey = 'dracula';

/** design/index.html lines 452 (day) and 453 (night). */
export const UP_NEXT: Readonly<Record<ContentVariant, readonly CatalogueKey[]>> = {
  day: ['dracula', 'janeeyre', 'sherlock', 'treasure', 'olivertwist', 'willows', 'scarlet', 'emma', 'littlewomen'],
  night: ['dracula', 'frankenstein', 'usher', 'carmilla', 'vampyre', 'kinginyellow', 'phantom', 'beetle', 'sevenstars', 'otranto'],
};

/**
 * Cread's featured shelf on the Library_Screen's Explore tab, newest pick last (UI review, screen 15):
 * catalogue books with covers that are on none of the User's seeded shelves, classics by day and the
 * gothic and horror ones after dark.
 */
/** The librarians' line for this week's featured shelf, by Content_Variant (UI review). */
export const FEATURED_THEME: Readonly<Record<ContentVariant, string>> = {
  day: 'This week: long journeys and the people who take them',
  night: 'This week: what waits in the fog',
};

export const FEATURED: Readonly<Record<ContentVariant, readonly CatalogueKey[]>> = {
  day: ['annakarenina', 'gatsby', 'eightydays', 'callwild', 'northanger', 'junglebook', 'moonstone', 'peterpan', 'oz', 'kidnapped'],
  night: ['hound', 'invisible', 'moreau', 'heartdark', 'womanwhite', 'moonstone', 'amontillado', 'reddeath', 'dubliners', 'northanger'],
};

/** design/index.html lines 217-226. */
export const FIRST_BOOKS: Readonly<Record<ContentVariant, readonly CatalogueKey[]>> = {
  day: ['happyprince', 'ripvanwinkle', 'peterrabbit'],
  night: ['amontillado', 'reddeath', 'wallpaper'],
};

/**
 * The day each finished book was finished, within its `CASE` month (March or April 2027). Only
 * The Time Machine's day (31 March) is printed; the others are spread over their months in shelf
 * order, before the Demo_Date.
 */
const FINISHED_ON: Readonly<Record<(typeof FINISHED)[number], string>> = {
  sleepyhollow: '2027-03-30',
  timemachine: '2027-03-31',
  jekyll: '2027-04-03',
  carol: '2027-04-06',
  wallpaper: '2027-04-09',
};

/** design/index.html lines 504-513, `.libcard.icard`. */
const card = (
  title: string,
  author: string,
  year: number,
  readMinutes: number,
  pages: number,
  checkpoints: number,
  bookId?: BookId
): IndexCard => ({ title, author, year, pages, readMinutes, checkpoints, ...(bookId ? { bookId } : {}) });

export const DRAWERS: Partial<Record<DrawerId, Record<ContentVariant, IndexCard[]>>> = {
  short: {
    day: [
      card('The Cask of Amontillado', 'Edgar Allan Poe', 1846, 10, 5, 1, 'amontillado'),
      card('The Gift of the Magi', 'O. Henry', 1905, 11, 6, 1),
      card('The Masque of the Red Death', 'Edgar Allan Poe', 1842, 12, 6, 1, 'reddeath'),
      card("The Monkey's Paw", 'W. W. Jacobs', 1902, 18, 10, 2),
    ],
    night: [
      card('The Open Window', 'Saki', 1914, 8, 4, 1),
      card('The Tell-Tale Heart', 'Edgar Allan Poe', 1843, 12, 6, 1),
      card('The Signal-Man', 'Charles Dickens', 1866, 16, 8, 1),
      card("The Monkey's Paw", 'W. W. Jacobs', 1902, 18, 10, 2),
    ],
  },
};

/**
 * The catalogue books filed in the drawers the Prototype leaves unfilled (UI review: they opened on
 * an empty screen). Poetry has no catalogue book yet and stays empty.
 */
export const DRAWER_BOOKS: Readonly<Record<Exclude<DrawerId, 'short'>, readonly BookId[]>> = {
  gothic: ['otranto', 'vampyre', 'frankenstein', 'usher', 'carmilla', 'jekyll', 'dracula', 'beetle', 'kinginyellow', 'sevenstars', 'phantom', 'northanger', 'wuthering'],
  russian: ['crime', 'annakarenina', 'karamazov', 'warandpeace'],
  mystery: ['sherlock', 'hound', 'moonstone', 'womanwhite', 'mummy'],
  adventure: ['treasure', 'kidnapped', 'eightydays', 'callwild', 'junglebook', 'heartdark', 'moreau', 'montecristo', 'musketeers', 'huckfinn', 'tomsawyer', 'mobydick', 'donquixote'],
  poetry: [],
};

/** The text offset that starts a Canonical_Page of a Bundled_Book (0 for other books). */
function pageStart(bookId: BookId, page: number): number {
  if (!isBundledBookId(bookId)) return 0;
  const offsets = loadBundledBook(bookId).canonicalOffsets;
  return offsets[Math.max(0, Math.min(page, offsets.length - 1) - 1)] ?? 0;
}

function state(bookId: BookId, page: number, extra: Partial<ReadingState> = {}): ReadingState {
  return { bookId, furthestPage: page, positionOffset: pageStart(bookId, page), ...extra };
}

export function seedLibrary(time: SeedTime): LibraryRecord {
  return {
    // Night Shift reads Dracula and the User is in it, so it is on their Reading shelf (UI review: a
    // club's book goes on Reading); read 20 hours ago, it comes after the other three
    reading: [...Object.keys(READING), CLUB_BOOK],
    finished: FINISHED.map((bookId) => ({ bookId, finishedOn: time.shift(FINISHED_ON[bookId]) })),
    upNext: { day: UP_NEXT.day.filter((id) => id !== CLUB_BOOK), night: UP_NEXT.night.filter((id) => id !== CLUB_BOOK) },
  };
}

/** The User's place in each book: the Reading shelf (Crime and Punishment read last), Dracula and the finished books. */
export function seedReading(time: SeedTime): ReadingState[] {
  return [
    state('crime', 112, { lastTurnAt: time.hoursAgo(1) }),
    state('mummy', 160, { lastTurnAt: time.hoursAgo(30) }),
    state('pride', 14, { lastTurnAt: time.at(time.shift('2027-04-11'), '21:00') }),
    state('dracula', 78, { lastTurnAt: time.hoursAgo(20) }),
    ...FINISHED.map((bookId) =>
      state(bookId, META[bookId][3], { finishedOn: time.shift(FINISHED_ON[bookId]) })
    ),
  ];
}

/** Other_Readers' places. */
export function seedReaderReading(time: SeedTime): Record<ReaderId, ReadingState[]> {
  return {
    [R.iris]: [
      state('crime', 158, { lastTurnAt: time.hoursAgo(3) }),
      state('dracula', 100, { lastTurnAt: time.hoursAgo(26) }),
      state('pride', META.pride[3], { finishedOn: time.shift('2026-03-21') }),
    ],
    [R.pixel]: [
      state('crime', 70, { lastTurnAt: time.hoursAgo(28) }),
      state('dracula', 74, { lastTurnAt: time.hoursAgo(5) }),
      state('pride', 212),
    ],
    [R.marlow]: [
      state('crime', 30, { lastTurnAt: time.at(time.daysAgo(3), '22:00') }),
      state('dracula', 61, { lastTurnAt: time.at(time.daysAgo(4), '22:00') }),
    ],
    [R.ishmael]: [state('dracula', 85, { lastTurnAt: time.hoursAgo(22) })],
    [R.quillon]: [state('dracula', 61, { lastTurnAt: time.hoursAgo(48) })],
  };
}

/**
 * Canonical_Pages read per day: 8 today, and 204 more over April's other Lit_Days so that April
 * reads 212 (the 11 Lit_Days of 1 to 12 April, the 7th being frozen).
 */
export function seedPageLog(time: SeedTime): PageTurnLog[] {
  const aprilLit = [12, 11, 10, 9, 8, 7, 5, 4, 3, 2, 1];
  return [
    ...aprilLit.map((ago, i): PageTurnLog => ({ date: time.daysAgo(ago), bookId: 'crime', pages: i < 6 ? 19 : 18 })),
    { date: time.today, bookId: 'crime', pages: 8 },
  ];
}

/**
 * The Reading_Pace of Seed_Data is 1.2 minutes per page (Requirement 27.3, "⌊8 × 1.2⌋ = 9"; the
 * Chapter_Done_Screen's "20 pages today, 24 min", design/index.html line 785), so each logged
 * day's active minutes are its pages times 1.2.
 */
export const SEED_MINUTES_PER_PAGE = 1.2;

export function seedActiveMinutes(time: SeedTime): ActiveMinutesRecord[] {
  return seedPageLog(time).map(({ date, pages }) => ({ date, minutes: pages * SEED_MINUTES_PER_PAGE }));
}

/**
 * When the User took each book onto the Reading shelf: Crime and Punishment "Borrowed 30 Mar 2027"
 * (design/index.html line 806, #finished) and Pride and Prejudice on 11 April (line 539, #book).
 */
export function seedBorrowedOn(time: SeedTime): Partial<Record<BookId, ISODate>> {
  return { crime: time.shift('2027-03-30'), pride: time.shift('2027-04-11') };
}

/** design/index.html lines 537-539. */
export function seedBorrowHistory(time: SeedTime): Partial<Record<BookId, BorrowRecordSeed[]>> {
  return {
    pride: [
      { readerId: R.iris, date: time.shift('2026-03-02'), outcome: { kind: 'finished', days: 19 } },
      { readerId: R.pixel, date: time.shift('2026-07-14'), outcome: { kind: 'stopped', page: 212 } },
      { readerId: USER_ID, date: time.shift('2027-04-11'), outcome: { kind: 'reading', page: 14 } },
    ],
  };
}
