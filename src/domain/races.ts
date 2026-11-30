/** Races and the weekly league (Requirements 41.8, 41.9, 47 to 49). */
import type { BookId } from './bundledBook';
import type { ReaderId } from './exchange';
import type { RaceId } from './ids';
import type { ReaderSummary } from './readers';
import type { SealBadge } from './seals';
import type { Instant, ISODate } from './time';

/** The Length options of the New_Race_Screen (48.2). */
export type RaceLength = 'twoWeeks' | 'fourWeeks' | 'noDeadline';

/** The Rules toggles; Checkpoints always gate pages (48.1). */
export interface RaceRules {
  evenStart: boolean;
  ghostPace: boolean;
}

/** One reader's standing in a race (47.1, 49.1). */
export interface RaceReader {
  reader: ReaderSummary;
  furthestPage: number;
  /** Pages before the reader's first unpassed Checkpoint (Race_Position, 41.8). */
  racePosition: number;
  checkpointsPassed: number;
  checkpointsMet: number;
  /** The page of the Checkpoint holding the reader, while one does (the lock icon). */
  heldAt?: number;
  finishedOn?: ISODate;
  /** The page the reader was on when they joined: with Even start, race pages count from here (UI review). */
  startPage?: number;
  /** The day the reader joined; later than the race's start for a late joiner (Ghost pace). */
  joinedOn?: ISODate;
}

/** A Checkpoint marker on a Track. `setBy` is unset for an automatic Checkpoint. */
export interface TrackMarker {
  page: number;
  setBy?: ReaderId;
}

/** `waiting`: invitations out and nobody has joined yet (47.2). */
export type RaceState = 'waiting' | 'running' | 'finished';

export interface Race {
  id: RaceId;
  bookId: BookId;
  startedBy: ReaderId;
  length: RaceLength;
  rules: RaceRules;
  state: RaceState;
  startedOn?: ISODate;
  endsOn?: ISODate;
  endedOn?: ISODate;
  /** Readers who joined, the User among them once joined. */
  readers: RaceReader[];
  /** Readers invited who have not joined yet. */
  invited: ReaderSummary[];
  markers: TrackMarker[];
  /**
   * The race pages every racer must cover (UI review). With Even start it is the pages left for the
   * racer who started furthest back, and pages count from each racer's own start; otherwise the book.
   */
  distance?: number;
  /** The first racer to cover the distance with every friend-set Checkpoint passed. */
  winner?: ReaderId;
  /**
   * Ghost pace, for a User who joined late: the race pages the leader had covered after as many days
   * as the User has been in the race (UI review).
   */
  ghost?: number;
}

/** "Send {n} invitations" (48.7). */
export interface NewRace {
  bookId: BookId;
  readers: ReaderId[];
  length: RaceLength;
  rules: RaceRules;
}

/** The Race_End_Screen stats and seal (49.1). */
export interface RaceResult {
  raceId: RaceId;
  place: number;
  daysFirstToLast: number;
  xpEarned: number;
  checkpointsPassed: number;
  questionsSet: number;
  seal?: SealBadge;
}

/**
 * The league is one global ranking of every reader by the XP they earned this week (UI review: races are
 * between friends and club members; the league is the whole library). The week ends for everyone at once,
 * Monday 00:00 UTC; there are no tiers.
 */
/** The User's place this week, "12th of 340 this week" (27.1). */
export interface LeagueStanding {
  rank: number;
  /** Readers ranked this week, the User counted even with no XP yet. */
  size: number;
}

export interface LeagueRow {
  rank: number;
  reader: ReaderSummary;
  xp: number;
  you: boolean;
  friend: boolean;
}

/**
 * This week's ranking as the Leaderboard shows it (49.5): the top ten, the readers around the User and
 * the User's friends, by rank; ranks between them are skipped.
 */
export interface League {
  rows: LeagueRow[];
  /** Readers ranked this week. */
  size: number;
  weekEndsAt: Instant;
  /** The week that just closed, until its results card is put away (UI review). */
  lastWeek?: LeagueWeekResult;
}

/** How the User's last week ended: their place among the readers ranked that week. */
export interface LeagueWeekResult {
  rank: number;
  size: number;
}
