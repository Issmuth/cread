/**
 * Seed_Data: clubs, Night Shift's members and the Dracula read-along.
 *
 * Sources:
 * - `CLUBS`: design/app.js lines 806-812 (names, books, weeks, due lines). Member counts of the
 *   clubs the User is not in are those of #find, "12 readers", "48 readers", "9 readers"
 *   (design/index.html lines 1109-1111); `CLUBS` counts them with the User once joined.
 *   "The Slow Burn" is left out: it is the club the New_Club_Screen creates (53).
 * - The User's clubs: design/app.js line 813 (`const mine=['nightshift']`).
 * - Night Shift's members, meeting place and notification switch: design/index.html lines
 *   1064-1081 (#members); the meeting place is `CLUBPLACES`, design/app.js line 865.
 * - The read-along: design/index.html lines 1152-1170 (#readalong: starts 3 May, "in 20 days",
 *   "4 of your club joined", the first five entries).
 */
import type { Club, ReadAlong } from '@/domain';
import type { ClubsRecord } from '../graph';
import {
    CLUB_NIGHT_SHIFT,
    CLUB_SHORT_STORY_SUNDAYS,
    CLUB_SLOW_RUSSIANS,
    CLUB_WHITBY_WATCH,
    READ_ALONG_DRACULA,
} from './ids';
import { CORNER_CAFE } from './places';
import { R, USER_ID } from './readers';
import type { SeedTime } from './seedTime';

/**
 * The Prototype names no founder for the clubs the User is not in; these ids stand for readers
 * outside the seeded world.
 */
const unknownFounder = (clubId: string) => `founder-${clubId}`;

/** design/app.js lines 806-812. */
export const CLUBS: readonly Club[] = [
  {
    id: CLUB_NIGHT_SHIFT,
    name: 'Night Shift',
    bookId: 'dracula',
    memberCount: 6,
    week: 'Chapters 5 to 8',
    due: { kind: 'onPace', day: 0, onPace: 4 },
    founder: R.iris,
    meeting: { place: { ...CORNER_CAFE }, day: 0, time: '16:00' },
    openToAnyone: false,
  },
  {
    id: CLUB_SLOW_RUSSIANS,
    name: 'Slow Russians',
    bookId: 'annakarenina',
    memberCount: 12,
    week: 'Part 1, chapters 1 to 12',
    due: { kind: 'note', text: '10 pages a day · due Sunday' },
    founder: unknownFounder(CLUB_SLOW_RUSSIANS),
    openToAnyone: true,
  },
  {
    id: CLUB_SHORT_STORY_SUNDAYS,
    name: 'Short Story Sundays',
    bookId: 'amontillado',
    memberCount: 48,
    tagline: 'one story a week',
    week: 'The Cask of Amontillado',
    due: { kind: 'note', text: 'Read it by Sunday evening' },
    founder: unknownFounder(CLUB_SHORT_STORY_SUNDAYS),
    openToAnyone: true,
  },
  {
    id: CLUB_WHITBY_WATCH,
    name: 'Whitby Watch',
    bookId: 'dracula',
    memberCount: 9,
    tagline: 'Dracula by the calendar',
    readAlongId: READ_ALONG_DRACULA,
    week: 'Starts on 3 May',
    due: { kind: 'note', text: 'Entries open on the dates they were written' },
    founder: unknownFounder(CLUB_WHITBY_WATCH),
    openToAnyone: true,
  },
];

export function seedClubs(): ClubsRecord {
  return {
    all: CLUBS.map((c) => ({ ...c, due: { ...c.due }, ...(c.meeting ? { meeting: { ...c.meeting } } : {}) })),
    members: {
      // design/index.html lines 1066-1071, in screen order.
      [CLUB_NIGHT_SHIFT]: [
        { readerId: R.iris, chapter: 8, status: { kind: 'founder' } },
        { readerId: R.ishmael, chapter: 7, status: { kind: 'onPace' } },
        { readerId: R.pixel, chapter: 6, status: { kind: 'onPace' } },
        { readerId: USER_ID, chapter: 6, status: { kind: 'onPace' } },
        { readerId: R.marlow, chapter: 5, status: { kind: 'quiet', days: 3 } },
        { readerId: R.quillon, chapter: 5, status: { kind: 'behind', chapters: 2 } },
      ],
    },
    mine: [CLUB_NIGHT_SHIFT],
    notifyNewNotes: { [CLUB_NIGHT_SHIFT]: true },
  };
}

/** design/index.html lines 1152-1170. The entries open on the dates in the book, 3 to 9 May. */
export function seedReadAlongs(time: SeedTime): ReadAlong[] {
  return [
    {
      id: READ_ALONG_DRACULA,
      bookId: 'dracula',
      title: 'Dracula by the calendar',
      description: 'The novel is diaries and letters. Each one unlocks on the date it was written.',
      startsOn: time.shift('2027-05-03'),
      joined: false,
      // Whitby Watch hosts it (UI review): its 9 readers are the read-along's.
      clubJoined: 9,
      clubId: CLUB_WHITBY_WATCH,
      clubName: 'Whitby Watch',
      entries: [
        { date: time.shift('2027-05-03'), mark: '_3 May.', title: "Jonathan Harker's journal", place: 'Bistritz', minutes: 14 },
        { date: time.shift('2027-05-04'), mark: '_4 May.', title: "Jonathan Harker's journal", place: 'The road to the castle', minutes: 9 },
        { date: time.shift('2027-05-05'), mark: '_5 May.', title: "Jonathan Harker's journal", place: 'The castle', minutes: 18 },
        { date: time.shift('2027-05-07'), mark: '_7 May.', title: "Jonathan Harker's journal", place: '', minutes: 11 },
        { date: time.shift('2027-05-09'), mark: '_9 May.', title: 'Letter, Mina Murray to Lucy Westenra', place: '', minutes: 3 },
      ],
    },
  ];
}
