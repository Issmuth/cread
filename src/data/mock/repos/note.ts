/**
 * NoteRepo on the Mock_Backend (Requirements 38.5, 50.4, 51).
 *
 * The note visibility rule (51.6, 76.6) is `partitionNotes`: a note shows only to readers in its
 * audience who have reached its page (or finished the book, for a last-page note); the rest of the
 * audience's notes are counted as waiting, each note exactly once (51.7). Notes by blocked readers
 * are left out. A new note goes to the top of the stored notes, so it shows first (51.5).
 */
import type { Audience, BookId, Kudos, NewNote, Note, NoteId, NotesForReader, NoteView, ReaderId } from '@/domain';
import { partitionNotes, type NoteReader } from '@/engines/noteVisibility';
import type { NoteRepo } from '../../repositories';
import { chapterOf } from '../chapters';
import { fail, found, mutate, newId, type MockContext } from '../context';
import { catalogueBook, friendIds, readerSummary } from '../derive';
import type { MockGraph, NoteRecord } from '../graph';
import { countKudosGiven } from './seal';
const AUDIENCES: readonly Audience[] = ['club', 'friends', 'me', 'race', 'everyone'];
const without = (ids: Iterable<ReaderId>, me: ReaderId): ReaderId[] => [...new Set(ids)].filter((id) => id !== me);
/** The facts about the User that decide which notes the User sees. */
export function userNoteReader(g: MockGraph): NoteReader {
  const clubmates: Partial<Record<BookId, ReaderId[]>> = {};
  for (const club of g.clubs.all) {
    if (!g.clubs.mine.includes(club.id)) continue;
    const members = (g.clubs.members[club.id] ?? []).map((m) => m.readerId);
    clubmates[club.bookId] = without([...(clubmates[club.bookId] ?? []), ...members], g.userId);
  }
  const racers: Partial<Record<BookId, ReaderId[]>> = {};
  for (const race of g.races) {
    if (!race.readers.some((r) => r.reader.id === g.userId)) continue;
    racers[race.bookId] = without([...(racers[race.bookId] ?? []), ...race.readers.map((r) => r.reader.id)], g.userId);
  }
  return {
    id: g.userId,
    friends: friendIds(g),
    clubmates,
    racers,
    furthest: Object.fromEntries(g.reading.map((r) => [r.bookId, r.furthestPage])),
    finished: g.library.finished.map((f) => f.bookId),
  };
}
const asNote = (r: NoteRecord): Note => ({
  id: r.id,
  bookId: r.bookId,
  page: r.page,
  author: r.author,
  audience: r.audience,
  text: r.text,
  ...(r.lastPage ? { lastPage: true } : {}),
  createdAt: r.createdAt,
});
function view(g: MockGraph, record: NoteRecord): NoteView {
  return {
    note: asNote(record),
    writer: readerSummary(g, record.author),
    chapter: chapterOf(record.bookId, record.page),
    kudos: { ...record.kudos },
  };
}
/**
 * The notes on a book the User may read, and the count and first chapter of those waiting (51.6, 50.4);
 * `by`, when given, keeps only those readers' notes (a club's members).
 */
export function notesForReader(g: MockGraph, bookId: BookId, by?: readonly string[]): NotesForReader {
  const notes = g.notes.filter((n) => n.bookId === bookId && !g.blocked.includes(n.author) && (by === undefined || by.includes(n.author)));
  const { shown, waiting } = partitionNotes(notes, userNoteReader(g));
  const first = waiting.reduce<NoteRecord | undefined>((low, n) => (!low || n.page < low.page ? n : low), undefined);
  return {
    shown: shown.map((n) => view(g, n)),
    waiting: waiting.length,
    ...(first ? { waitingChapter: chapterOf(bookId, first.page) } : {}),
  };
}
export function createNoteRepo(ctx: MockContext): NoteRepo {
  return {
    async forBook(bookId: BookId): Promise<NotesForReader> {
      const g = ctx.store.get();
      catalogueBook(g, bookId);
      return notesForReader(g, bookId);
    },
    async add(note: NewNote): Promise<Note> {
      const text = note.text.trim();
      if (text.length === 0) fail('invalid_input', 'A note needs some text');
      if (!AUDIENCES.includes(note.audience)) fail('invalid_input', 'Unknown audience');
      if (!Number.isInteger(note.page) || note.page < 1) fail('invalid_input', 'A note goes on a page from 1');
      const book = catalogueBook(ctx.store.get(), note.bookId);
      if (note.page > book.pages) fail('invalid_input', `"${book.title}" has ${book.pages} pages`);
      const id = newId(ctx, 'note');
      const createdAt = ctx.clock.now();
      return mutate(ctx, (g) => {
        const record: NoteRecord = {
          id,
          bookId: note.bookId,
          page: note.page,
          author: g.userId,
          audience: note.audience,
          text,
          ...(note.lastPage ? { lastPage: true } : {}),
          createdAt,
          kudos: { count: 0, given: false },
        };
        g.notes.unshift(record);
        return asNote(record);
      });
    },
    async setKudos(id: NoteId, given: boolean): Promise<Kudos> {
      return mutate(ctx, (g) => {
        const note = found(
          g.notes.find((n) => n.id === id),
          `Note "${id}"`
        );
        if (note.kudos.given !== given) {
          note.kudos = { count: Math.max(0, note.kudos.count + (given ? 1 : -1)), given };
          countKudosGiven(g, given ? 1 : -1);
        }
        return { ...note.kudos };
      });
    },
  };
}
