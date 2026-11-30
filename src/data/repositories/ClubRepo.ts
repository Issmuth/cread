import type { Club, ClubDetail, ClubId, ISODate, NewClub, ReadAlong, ReadAlongId, ReaderSummary } from '@/domain';

/** Clubs and read-alongs (Requirements 27.6, 50, 52 to 54). */
export interface ClubRepo {
  /** The clubs the User is in, for the Club_Sheet (50.5). */
  listMine(): Promise<Club[]>;
  /** The Club_Screen and Members_Screen data (50.1 to 50.7, 52.1 to 52.3). Rejects `not_found`. */
  get(id: ClubId): Promise<ClubDetail>;
  /** "Clubs open to join" on the Find_Screen (53.1). */
  listOpen(): Promise<Club[]>;
  /** "Join" (53.3). */
  join(id: ClubId): Promise<Club>;
  /** "Leave the club" (52.4). */
  leave(id: ClubId): Promise<void>;
  /**
   * The start button of the New_Club_Screen (53.6); a meeting place joins the club places (53.7).
   * Rejects `invalid_input` without a name or a reader.
   */
  create(club: NewClub): Promise<Club>;
  /** "Tell me about new notes" (52.3). */
  setNotifyNewNotes(id: ClubId, on: boolean): Promise<void>;
  /** Rejects `not_found` for an unknown read-along. */
  getReadAlong(id: ReadAlongId): Promise<ReadAlong>;
  /**
   * The read-along Today shows: one the User joined that is still running, else the one with the
   * earliest start on or after today, or null when there is none (27.6, UI review).
   */
  nextReadAlong(): Promise<ReadAlong | null>;
  /** "Join the read-along" (54.2); it also joins the host club (UI review). */
  joinReadAlong(id: ReadAlongId): Promise<ReadAlong>;
  /** Members of the User's clubs who are not their friends, for race invites (UI review). */
  mates(): Promise<ReaderSummary[]>;
  /** Marks the entry of that date read, at the end of the entry in the reader (UI review). */
  markEntryRead(id: ReadAlongId, date: ISODate): Promise<ReadAlong>;
}
