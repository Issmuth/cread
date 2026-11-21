/**
 * Seed_Data: friendships, friend cards, the friend request and reader suggestions.
 *
 * Sources:
 * - Friend cards: design/app.js lines 731-740 (`const FRIENDS`).
 * - Friends list and the request: design/index.html lines 1507-1516 (#friends).
 * - Suggestions: design/index.html lines 1101-1102 (#find, "Readers you may know").
 * - Clerval's request "3 h ago": design/index.html line 416 (#inbox).
 */
import type { ReaderId } from '@/domain';
import type { FriendProfileRecord, FriendRequestRecord, FriendRowRecord, SuggestionRecord } from '../graph';
import { CLUB_NIGHT_SHIFT, FRIEND_REQUEST_CLERVAL, PAPER_MY_DRACULA, RACE_CRIME } from './ids';
import { R, USER_ID } from './readers';
import { badge, SEAL } from './seals';
import type { SeedTime } from './seedTime';

/** Each pair once. Clerval is a "Friend of Irisftw". */
export const FRIENDSHIPS: [ReaderId, ReaderId][] = [
  [USER_ID, R.iris],
  [USER_ID, R.pixel],
  [USER_ID, R.marlow],
  [R.iris, R.clerval],
];

/** design/index.html lines 1514-1516. */
export const FRIEND_ROWS: FriendRowRecord[] = [
  { readerId: R.iris, status: { kind: 'streak', days: 30 }, readingBookId: 'crime' },
  { readerId: R.pixel, status: { kind: 'friendStreak', days: 9 }, readingBookId: 'dracula' },
  { readerId: R.marlow, status: { kind: 'quiet', days: 3 }, readingBookId: 'dracula' },
];

/** design/app.js lines 731-740. */
export const FRIEND_PROFILES: FriendProfileRecord[] = [
  {
    readerId: R.iris,
    stamps: [{ kind: 'league', league: 'cloth' }, { kind: 'streak', days: 30 }],
    racesWon: { you: 2, them: 3 },
    booksInCommon: 3,
    readingNow: [
      { bookId: 'crime', via: { kind: 'race', raceId: RACE_CRIME, page: 158 }, note: { kind: 'ahead', pages: 46 } },
      { bookId: 'dracula', via: { kind: 'club', clubId: CLUB_NIGHT_SHIFT, chapter: 8 }, note: { kind: 'club', clubName: 'Night Shift' } },
    ],
    paper: { openToSwap: 7, tag: { kind: 'onYourUpNext', count: 2 } },
    seals: [
      badge(SEAL.days30, 'fire-simple', 'gold'),
      badge(SEAL.racesWon3, 'sword', 'red'),
      badge(SEAL.gothic2, 'skull', 'moss'),
      badge(SEAL.clubFounder, 'users-three', 'plum'),
    ],
    sealsPressed: 11,
  },
  {
    readerId: R.pixel,
    stamps: [{ kind: 'league', league: 'cloth' }, { kind: 'friendStreak', days: 9 }],
    racesWon: { you: 1, them: 0 },
    booksInCommon: 4,
    readingNow: [
      { bookId: 'crime', via: { kind: 'race', raceId: RACE_CRIME, page: 70 }, note: { kind: 'behind', pages: 42 } },
      { bookId: 'dracula', via: { kind: 'club', clubId: CLUB_NIGHT_SHIFT, chapter: 6 }, note: { kind: 'club', clubName: 'Night Shift' } },
    ],
    paper: { openToSwap: 5, tag: { kind: 'asksForYours', bookId: PAPER_MY_DRACULA } },
    seals: [
      badge(SEAL.days7, 'fire-simple', 'red'),
      badge(SEAL.firstRace, 'sword', 'gold'),
      badge(SEAL.books5, 'book-open', 'navy'),
      badge(SEAL.firstNote, 'chat-teardrop-text', 'teal'),
    ],
    sealsPressed: 6,
  },
  {
    readerId: R.marlow,
    stamps: [{ kind: 'league', league: 'cloth' }],
    racesWon: { you: 1, them: 0 },
    booksInCommon: 2,
    readingNow: [
      { bookId: 'crime', via: { kind: 'race', raceId: RACE_CRIME, page: 30 }, note: { kind: 'rereading' } },
      { bookId: 'dracula', via: { kind: 'club', clubId: CLUB_NIGHT_SHIFT, chapter: 5 }, note: { kind: 'quiet', days: 3 } },
    ],
    paper: { openToSwap: 7, tag: { kind: 'youAsked' } },
    seals: [badge(SEAL.days7, 'fire-simple', 'red'), badge(SEAL.books5, 'book-open', 'navy')],
    sealsPressed: 2,
  },
];

export function seedFriendRequests(time: SeedTime): FriendRequestRecord[] {
  return [{ id: FRIEND_REQUEST_CLERVAL, from: R.clerval, at: time.hoursAgo(3), friendOf: R.iris }];
}

/** design/index.html lines 1101-1102. */
export const SUGGESTIONS: SuggestionRecord[] = [
  { readerId: R.quillon, reason: { kind: 'club', clubId: CLUB_NIGHT_SHIFT, clubName: 'Night Shift' }, requested: false },
  { readerId: R.thornfield, reason: { kind: 'league', rank: 1 }, requested: false },
];
