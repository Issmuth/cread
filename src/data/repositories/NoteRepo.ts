import type { BookId, Kudos, NewNote, Note, NoteId, NotesForReader } from '@/domain';

/** Margin notes (Requirements 38.5, 40.5, 50.4, 51). */
export interface NoteRepo {
  /** The notes on a book the User may read and the count waiting past the User's page (51.6, 51.7). */
  forBook(bookId: BookId): Promise<NotesForReader>;
  /** "Leave the note" (51.5). Rejects `invalid_input` when the text is empty after trimming (51.4). */
  add(note: NewNote): Promise<Note>;
  /** Gives or takes back kudos on a note (50.4). */
  setKudos(id: NoteId, given: boolean): Promise<Kudos>;
}
