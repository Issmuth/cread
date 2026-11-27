/**
 * The Seed_Data graph (77): the Prototype's sample world, built relative to the Mock_Clock (77.4).
 *
 * Each table lives in its own module with a header naming its Prototype source (77.6):
 * `books` (BOOKS, META), `case` (CASE, the year-on shelf), `readers` (the account, the
 * Other_Readers, TAKEN), `library`, `streak`, `friends` (FRIENDS), `inbox`, `feed`, `races`,
 * `league`, `clubs` (CLUBS, the read-along), `notes` (NOTES), `checkpoints` (PASSAGES), `words`
 * (WORDS), `paper` (PAPER, EDITIONS, SHELVES), `exchange` (requests, swap no. 0007, REPLIES),
 * `places` (VENUES, CLUBPLACES, myPlaces), `seals` and `settings`.
 */
import type { MockClock } from '../clock';
import type { MockGraph } from '../graph';
import { bookMetas, catalogue } from './books';
import { yearOnFinished } from './case';
import { seedCheckpoints } from './checkpoints';
import { seedClubs, seedReadAlongs } from './clubs';
import { seedChat, seedExchange } from './exchange';
import { seedFeed } from './feed';
import { FRIEND_PROFILES, FRIEND_ROWS, FRIENDSHIPS, seedFriendRequests, SUGGESTIONS } from './friends';
import { seedHunt } from './hunt';
import { seedInbox } from './inbox';
import { leagueFillerReaders, seedLeague } from './league';
import {
    DRAWERS,
    FIRST_BOOKS,
    seedActiveMinutes,
    seedBorrowedOn,
    seedBorrowHistory,
    seedLibrary,
    seedPageLog,
    seedReaderReading,
    seedReading
} from './library';
import { NOTE_DRAFTS, seedNotes } from './notes';
import { seedPlaces } from './places';
import { FRIEND_PASSED, seedRaceResults, seedRaces } from './races';
import { seedAccount, seedReaders, TAKEN, USER_ID } from './readers';
import { seedSeals } from './seals';
import { seedTime } from './seedTime';
import { QUESTS, SETTINGS, TOTALS } from './settings';
import { seedReaderDays, seedStreak } from './streak';
import { seedSavedWords, WORDS } from './words';
import { raceGate } from '@/engines/raceGating';
import { automaticCheckpoints, checkpointsOf, userStanding } from '../checkpointsOf';

export interface SeedOptions {
  /** The "year-on" seed: the Finished shelf holds the 36 books of `CASE` (77.5). */
  readonly yearOn?: boolean;
}

/** A deep copy of plain JSON data, so no two graphs share a mutable object. */
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * Makes the seed agree with itself across features (UI review): the User has answered every automatic
 * Checkpoint before their page in the books they are reading (two days ago, so today's quest is
 * untouched), and each running race's standings and markers come from the book's Checkpoints through
 * the same gate the app uses, not from hand-typed counts. Friends' passed Checkpoints are
 * `FRIEND_PASSED`: all of them unless a friend is held.
 */
function agree(g: MockGraph, time: ReturnType<typeof seedTime>): MockGraph {
  const at = time.hoursAgo(48);
  for (const state of g.reading) {
    if (!g.library.reading.includes(state.bookId)) continue;
    for (const c of automaticCheckpoints(state.bookId)) {
      if (c.page >= state.furthestPage || g.checkpoints.answered.some((a) => a.id === c.id)) continue;
      g.checkpoints.answered.push({ id: c.id, answer: c.rightIndex, right: true, at });
    }
  }
  for (const race of g.races) {
    if (race.state !== 'running') continue;
    const book = race.bookId;
    const checkpoints = checkpointsOf(g, book);
    const pages = checkpoints.map((c) => c.page);
    race.markers = checkpoints.map((c) => (c.setBy ? { page: c.page, setBy: c.setBy } : { page: c.page }));
    race.readers = race.readers.map((r) => {
      if (r.reader.id === g.userId) return { ...userStanding(g, book), startPage: 0 };
      const passed = FRIEND_PASSED[r.reader.id] ?? pages;
      return { ...r, ...raceGate(r.furthestPage, pages, passed), startPage: 0 };
    });
  }
  return g;
}

/** Builds the whole Seed_Data graph for the clock's current moment. */
export function buildSeedGraph(clock: MockClock, options: SeedOptions = {}): MockGraph {
  const time = seedTime(clock);
  const readers = [...seedReaders(time), ...leagueFillerReaders()];
  const library = seedLibrary(time);
  if (options.yearOn) library.finished = yearOnFinished(time);

  return agree({
    account: seedAccount(time),
    deviceAccounts: [],
    signedInEmail: null,
    userId: USER_ID,
    readers,
    takenNames: [...TAKEN],
    blocked: [],

    books: bookMetas(),
    catalogue: catalogue(),
    firstBooks: copy(FIRST_BOOKS) as MockGraph['firstBooks'],
    drawers: copy(DRAWERS),
    borrowHistory: seedBorrowHistory(time),

    library,
    reading: seedReading(time),
    readerReading: seedReaderReading(time),
    pageLog: seedPageLog(time),
    activeMinutes: seedActiveMinutes(time),
    borrowedOn: seedBorrowedOn(time),
    xpLog: [],
    hunt: seedHunt(),

    streak: seedStreak(time),
    readerDays: seedReaderDays(time),

    friendships: copy(FRIENDSHIPS),
    friendRows: copy(FRIEND_ROWS),
    friendProfiles: copy(FRIEND_PROFILES),
    friendRequests: seedFriendRequests(time),
    suggestions: copy(SUGGESTIONS),

    inbox: seedInbox(time, readers),
    feed: seedFeed(time),

    races: seedRaces(time, readers),
    raceResults: seedRaceResults(),
    league: seedLeague(time),

    clubs: seedClubs(),
    readAlongs: seedReadAlongs(time),

    notes: seedNotes(time),
    noteDrafts: copy(NOTE_DRAFTS),

    checkpoints: seedCheckpoints(),

    dictionary: copy(WORDS) as MockGraph['dictionary'],
    savedWords: seedSavedWords(time),

    exchange: seedExchange(time),
    chat: seedChat(),
    places: seedPlaces(time),

    seals: seedSeals(),
    settings: copy(SETTINGS),
    quests: { readTogether: { ...QUESTS.readTogether, on: time.today } },
    totals: copy(TOTALS),
  }, time);
}

export { MOCK_GRAPH_VERSION } from '../graph';
export type { MockGraph } from '../graph';

