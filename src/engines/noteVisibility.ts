/**
 * Note visibility (Requirement 51.6, 51.7): which margin notes a reader may open now and
 * which wait past the reader's page, so a note never spoils the book.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { BookId } from '../domain/bundledBook';
import type { ReaderId } from '../domain/exchange';
import type { Audience, Note } from '../domain/notes';

/** Who can read a note: the "Who can read it" choices of the Note_Screen (51.2). */
export type NoteAudience = Audience;

/** The fields of a note the rule reads. The domain `Note` satisfies this shape. */
export type VisibleNote = Pick<Note, 'bookId' | 'page' | 'author' | 'audience' | 'lastPage'>;

/** The facts about one reader that decide what the reader sees. */
export interface NoteReader {
  id: ReaderId;
  /** The reader's friends. */
  friends: readonly ReaderId[];
  /** Per book, the other members of the reader's clubs that read that book. */
  clubmates: Readonly<Partial<Record<BookId, readonly ReaderId[]>>>;
  /** Per book, the other readers in the reader's races on that book. */
  racers: Readonly<Partial<Record<BookId, readonly ReaderId[]>>>;
  /** Per book, the reader's Furthest_Page (0 or missing when not started). */
  furthest: Readonly<Partial<Record<BookId, number>>>;
  /** Books the reader has finished. */
  finished: readonly BookId[];
}

export interface NotePartition<N extends VisibleNote> {
  /** Notes the reader may open now, in input order. */
  shown: N[];
  /** Notes in the reader's audience that wait past the reader's page, in input order. */
  waiting: N[];
}

/** True when the reader is in the note's audience. The author is in every audience. */
export function inAudience(note: VisibleNote, reader: NoteReader): boolean {
  if (note.author === reader.id) return true;
  switch (note.audience) {
    case 'me':
      return false;
    case 'everyone':
      return true;
    case 'friends':
      return reader.friends.includes(note.author);
    case 'club':
      return (reader.clubmates[note.bookId] ?? []).includes(note.author);
    case 'race':
      return (reader.racers[note.bookId] ?? []).includes(note.author);
  }
}

/** True when the reader has got to the note: finished the book for a last-page note, else reached its page. */
export function hasReached(note: VisibleNote, reader: NoteReader): boolean {
  if (note.lastPage) return reader.finished.includes(note.bookId);
  return (reader.furthest[note.bookId] ?? 0) >= note.page;
}

/**
 * Splits the notes into those shown and those waiting for the reader (51.6). Each note in
 * the reader's audience lands in exactly one of the two lists; notes outside it in neither (51.7).
 */
export function partitionNotes<N extends VisibleNote>(
  notes: readonly N[],
  reader: NoteReader,
): NotePartition<N> {
  const result: NotePartition<N> = { shown: [], waiting: [] };
  for (const note of notes) {
    if (!inAudience(note, reader)) continue;
    if (hasReached(note, reader)) result.shown.push(note);
    else result.waiting.push(note);
  }
  return result;
}
