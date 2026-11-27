/** Readers, friends and profiles (Requirements 22.10, 53, 55, 61). */
import type { ReaderCard } from './account';
import type { BookId } from './bundledBook';
import type { ReaderId } from './exchange';
import type { ClubId, FriendRequestId, RaceId } from './ids';
import type { PaperShelfTag } from './paper';
import type { LeagueName, LeagueStanding } from './races';
import type { SealBadge } from './seals';
import type { Instant, ISODate } from './time';

/** The tinted letter avatars of app.css (`.av.c`, `.av.d`, `.av.i`, `.av.q`, `.av.t`); none is the plain `.av`. */
export type LetterTone = 'c' | 'd' | 'i' | 'q' | 't';

/**
 * How a reader is pictured: the User's own chosen face (`.av.face`, 22.10), a member photo (a `MEMBER_PHOTOS` key)
 * or a letter avatar.
 */
export type ReaderAvatar =
  | { kind: 'self' }
  | { kind: 'photo'; photo: string }
  | { kind: 'letter'; letter: string; tone?: LetterTone };

/** A reader as rows, pins, chips and avatars show one. */
export interface ReaderSummary {
  id: ReaderId;
  name: string;
  avatar: ReaderAvatar;
}

/** A reader with a Canonical_Page, e.g. friends in a chapter (40.2) or members on a Track (50.2). */
export interface ReaderPosition {
  reader: ReaderSummary;
  page: number;
}

/** A Stamp on another reader's Library_Card ("Cloth League", "30-day streak", "9 days with you"). */
export type ReaderStamp =
  | { kind: 'league'; league: LeagueName }
  | { kind: 'streak'; days: number }
  | { kind: 'friendStreak'; days: number };

/** The first part of a Friends_Screen row ("30-day streak", "9 days running with you", "Quiet for 3 days"). */
export type FriendStatus =
  | { kind: 'streak'; days: number }
  | { kind: 'friendStreak'; days: number }
  | { kind: 'quiet'; days: number };

export interface FriendListItem {
  reader: ReaderSummary;
  status: FriendStatus;
  /** The book the friend read most recently. */
  readingBookId?: BookId;
  /** How many other books the friend is reading ("and 1 more", UI review). */
  otherBooks?: number;
}

/** A friend request to the User (30.4, 61.4). `answer` is unset while it is open. */
export interface FriendRequest {
  id: FriendRequestId;
  from: ReaderSummary;
  at: Instant;
  /** The reader's league XP ("322 XP", index.html:1508). */
  xp: number;
  /** A friend of the User's they are also friends with ("Friend of Irisftw"). */
  friendOf?: ReaderSummary;
  answer?: 'accepted' | 'declined';
}

/** What a "Reading now" row says after the position ("46 ahead of you", "Night Shift club", ...). */
export type ReadingNowNote =
  | { kind: 'ahead'; pages: number }
  | { kind: 'behind'; pages: number }
  | { kind: 'rereading' }
  | { kind: 'club'; clubName: string }
  | { kind: 'quiet'; days: number };

/** One "Reading now" row of the Friend_Screen, opening the race or the club (55.2). */
export interface ReadingNowItem {
  bookId: BookId;
  via: { kind: 'race'; raceId: RaceId; page: number } | { kind: 'club'; clubId: ClubId; chapter: number };
  note: ReadingNowNote;
}

/** A friend's card and what the User shares with them (`FRIENDS` in app.js, 55.1). */
export interface FriendProfile {
  reader: ReaderSummary;
  readerNo: number;
  memberSince: ISODate;
  stamps: ReaderStamp[];
  racesWon: { you: number; them: number };
  booksInCommon: number;
  readingNow: ReadingNowItem[];
  paper: { openToSwap: number; tag?: PaperShelfTag };
  seals: SealBadge[];
  sealsPressed: number;
  /** The friend has an open Swap_Request to the User, so their paper row opens the Swap_Offer_Screen (55.3). */
  requestToYou: boolean;
}

/** Why the Find_Screen suggests a reader ("In Night Shift with you", "1st in your league"). */
export type SuggestionReason = { kind: 'club'; clubId: ClubId; clubName: string } | { kind: 'league'; rank: number };

/** A row of "Readers you may know" (53.1). */
export interface ReaderSuggestion {
  reader: ReaderSummary;
  reason: SuggestionReason;
  xp: number;
  requested: boolean;
}

/** The User's own card and counts on the Profile_Screen (61.1, 61.3). */
export interface MyProfile {
  card: ReaderCard;
  league: LeagueStanding;
  streak: number;
  booksFinished: number;
  pagesRead: number;
  /** Whole percent of Checkpoints met that the User passed. */
  checkpointsPassedPct: number;
  friends: number;
  wordsDueToday: number;
  suggestions: number;
}
