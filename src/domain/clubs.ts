/** Clubs, their members and meeting places, and read-alongs (Requirements 50, 52 to 54, 60.10). */
import type { BookId } from './bundledBook';
import type { ClockTime, Weekday } from './common';
import type { PublicPlace, ReaderId } from './exchange';
import type { ClubId, ReadAlongId } from './ids';
import type { NotesForReader } from './notes';
import type { ReaderSummary } from './readers';
import type { ISODate } from './time';

/**
 * A club's due line: "Due {day} · {k} of {n} readers on pace" where the club tracks pace (50.2), or a line of its
 * own otherwise ("10 pages a day · due Sunday", `CLUBS` in app.js).
 */
export type ClubDue = { kind: 'onPace'; day: Weekday; onPace: number } | { kind: 'note'; text: string };

/** A place a club meets at. A place typed by hand on the New_Club_Screen has no street or type (53.7). */
export interface MeetingPlace {
  name: string;
  street?: string;
  type?: PublicPlace['type'];
}

/** Where and when a club meets ("They meet on Sundays at the Corner Café", 52.1). */
export interface ClubMeeting {
  place: MeetingPlace;
  day?: Weekday;
  time?: ClockTime;
}

export interface Club {
  id: ClubId;
  name: string;
  bookId: BookId;
  memberCount: number;
  /** Shown in place of "reading {title}" ("one story a week", "Dracula by the calendar"). */
  tagline?: string;
  /** This week's target ("Chapters 5 to 8"). */
  week: string;
  due: ClubDue;
  founder: ReaderId;
  meeting?: ClubMeeting;
  openToAnyone: boolean;
  /** The read-along the club hosts, shown on its Club_Screen (UI review). */
  readAlongId?: ReadAlongId;
}

/** A member's line on the Members_Screen, "Chapter {c} · {status}" (52.2). */
export type MemberStatus =
  | { kind: 'founder' }
  | { kind: 'onPace' }
  | { kind: 'quiet'; days: number }
  | { kind: 'behind'; chapters: number };

export interface ClubMember {
  reader: ReaderSummary;
  chapter: number;
  page: number;
  status: MemberStatus;
  friend: boolean;
}

/** The Club_Screen and Members_Screen data for one club. */
export interface ClubDetail {
  club: Club;
  /** Empty for a club with no Track data (50.7). */
  members: ClubMember[];
  /** Canonical_Page of each chapter start, for the ticks under the Track. */
  chapterPages: number[];
  notes: NotesForReader;
  notifyNewNotes: boolean;
}

/** The Pace options of the New_Club_Screen (53.4). */
export type ClubPace = 'chapterADay' | 'fourChaptersAWeek';

export interface NewClub {
  name: string;
  bookId: BookId;
  pace: ClubPace;
  meetingPlace?: string;
  readers: ReaderId[];
  openToAnyone: boolean;
}

/** A club meeting place offered for Meet_Ups and listed on the Places_Screen (60.10, 64.1). */
export interface ClubPlace extends ClubMeeting {
  clubId: ClubId;
  clubName: string;
}

/** One dated entry of a read-along (54.3). Locked while its date is after the Mock_Clock's date. */
export interface ReadAlongEntry {
  date: ISODate;
  title: string;
  place: string;
  minutes: number;
  /** The heading that opens the entry in the book's text ("_3 May."), for finding its place. */
  mark?: string;
  /** The entry's first and last-plus-one character offsets in the reading text, when the book is bundled. */
  at?: number;
  end?: number;
  /** The User has read the entry (a missed entry stays open and shows "missed" until read). */
  read?: boolean;
}

export interface ReadAlong {
  id: ReadAlongId;
  bookId: BookId;
  title: string;
  description: string;
  startsOn: ISODate;
  joined: boolean;
  /** Readers in the host club ("9 readers in Whitby Watch"). */
  clubJoined: number;
  /** The club that hosts it: joining the read-along joins the club (UI review). */
  clubId?: ClubId;
  clubName?: string;
  entries: ReadAlongEntry[];
}
