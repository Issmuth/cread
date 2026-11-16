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

/** The ladder Paper › Cloth › Leather › Gilt, lowest first (49.4). */
export type LeagueName = 'paper' | 'cloth' | 'leather' | 'gilt';
export const LEAGUE_LADDER: readonly LeagueName[] = ['paper', 'cloth', 'leather', 'gilt'];

/** The User's place this week, "7th of 30 this week" (27.1). */
export interface LeagueStanding {
  league: LeagueName;
  rank: number;
  size: number;
}

export interface LeagueRow {
  rank: number;
  reader: ReaderSummary;
  xp: number;
  you: boolean;
  friend: boolean;
}

/** All readers of the User's league ranked by weekly XP (49.5). */
export interface League {
  name: LeagueName;
  rows: LeagueRow[];
  weekEndsAt: Instant;
}
