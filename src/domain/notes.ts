/** Margin notes (Requirements 38.5, 40.5, 50.4, 51). */
import type { BookId } from './bundledBook';
import type { Kudos } from './common';
import type { ReaderId } from './exchange';
import type { NoteId } from './ids';
import type { ReaderSummary } from './readers';
import type { Instant } from './time';

/** Who can read a note: the "Who can read it" choices of the Note_Screen (51.2). */
export type Audience = 'club' | 'friends' | 'me' | 'race' | 'everyone';

export interface Note {
  id: NoteId;
  bookId: BookId;
  /** The Canonical_Page the note is pinned to. */
  page: number;
  author: ReaderId;
  audience: Audience;
  text: string;
  /** Left from the Finished_Screen: opens only for readers who finished the book. */
  lastPage?: boolean;
  createdAt: Instant;
}

/** "Leave the note" (51.5). */
export interface NewNote {
  bookId: BookId;
  page: number;
  audience: Audience;
  text: string;
  lastPage?: boolean;
}

/** A note the User may read, as the Club_Screen, Contents_Screen and Reader_Screen show it. */
export interface NoteView {
  note: Note;
  writer: ReaderSummary;
  chapter: number;
  kudos: Kudos;
}

/** The notes on a book for the User: those shown and a count of those waiting past the User's page (51.6). */
export interface NotesForReader {
  shown: NoteView[];
  waiting: number;
  /** The chapter of the first waiting note ("{n} notes wait in chapter {c}", 50.4). */
  waitingChapter?: number;
}
