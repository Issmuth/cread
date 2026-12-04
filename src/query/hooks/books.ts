/** Catalogue and book metadata, shelves and reading progress, notes, saved words and the dictionary. */
import type {
    BookDetail,
    BookId,
    CatalogueBook,
    ChapterDoneSummary,
    DailyPart,
    FeaturedShelf,
    ContentVariant,
    DictionaryEntry,
    DrawerId,
    FinishedSummary,
    IndexCard,
    Library,
    NewNote,
    NoteId,
    NotesForReader,
    ReaderPosition,
    ReadingState,
    SavedWord,
    TodaySummary,
    WordRating,
} from '@/domain';

import { appOutbox } from '../appOutbox';
import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

// catalogue

export function useBook(id: BookId, options?: Opts<CatalogueBook>) {
  return useRepoQuery(keys.catalogue.book(id), (r) => r.catalogue.getBook(id), options);
}

export function useBooks(ids: readonly BookId[], options?: Opts<CatalogueBook[]>) {
  return useRepoQuery(keys.catalogue.books(ids), (r) => r.catalogue.getBooks(ids), options);
}

export function useBookDetail(id: BookId, options?: Opts<BookDetail>) {
  return useRepoQuery(keys.catalogue.detail(id), (r) => r.catalogue.getBookDetail(id), options);
}

export function useFirstBookOptions(variant: ContentVariant, options?: Opts<CatalogueBook[]>) {
  return useRepoQuery(keys.catalogue.firstBookOptions(variant), (r) => r.catalogue.firstBookOptions(variant), options);
}

export function useFeatured(variant: ContentVariant, options?: Opts<FeaturedShelf>) {
  return useRepoQuery(keys.catalogue.featured(variant), (r) => r.catalogue.featured(variant), options);
}

export function useDrawer(id: DrawerId, variant: ContentVariant, options?: Opts<IndexCard[]>) {
  return useRepoQuery(keys.catalogue.drawer(id, variant), (r) => r.catalogue.drawer(id, variant), options);
}

export function useCatalogueSearch(query: string, options?: Opts<IndexCard[]>) {
  return useRepoQuery(keys.catalogue.search(query), (r) => r.catalogue.search(query), options);
}

/** Every Catalogue_Book, oldest published first (the "All books" shelf). */
export function useAllBooks(options?: Opts<CatalogueBook[]>) {
  return useRepoQuery(keys.catalogue.listAll(), (r) => r.catalogue.listAll(), options);
}

export function useBestMatch(query: string, options?: Opts<CatalogueBook | null>) {
  return useRepoQuery(keys.catalogue.bestMatch(query), (r) => r.catalogue.bestMatch(query), options);
}

// shelves

export function useLibrary(variant: ContentVariant, options?: Opts<Library>) {
  return useRepoQuery(keys.shelf.library(variant), (r) => r.shelf.getLibrary(variant), options);
}

export function useAddToReadingMutation() {
  return useRepoMutation('shelf.addToReading', (r, bookId: BookId) => r.shelf.addToReading(bookId));
}

export function useAddToUpNextMutation() {
  return useRepoMutation('shelf.addToUpNext', (r, bookId: BookId) => r.shelf.addToUpNext(bookId));
}

export function useRemoveFromUpNextMutation() {
  return useRepoMutation('shelf.removeFromUpNext', (r, bookId: BookId) => r.shelf.removeFromUpNext(bookId));
}

export function useMarkFinishedMutation() {
  // kept on the phone while offline, and sent when the server answers again (UI review)
  return useRepoMutation('shelf.markFinished', (_r, bookId: BookId) => appOutbox().markFinished(bookId));
}

// reading progress

export function useReadingState(bookId: BookId, options?: Opts<ReadingState>) {
  return useRepoQuery(keys.reading.state(bookId), (r) => r.reading.getState(bookId), options);
}

export function useReadingStates(options?: Opts<ReadingState[]>) {
  return useRepoQuery(keys.reading.states(), (r) => r.reading.listStates(), options);
}

export function useTodaySummary(options?: Opts<TodaySummary>) {
  return useRepoQuery(keys.reading.today(), (r) => r.reading.todaySummary(), options);
}

export function useFriendsInBook(bookId: BookId, options?: Opts<ReaderPosition[]>) {
  return useRepoQuery(keys.reading.friendsInBook(bookId), (r) => r.reading.friendsInBook(bookId), options);
}

export function useChapterDone(bookId: BookId, chapter: number, options?: Opts<ChapterDoneSummary>) {
  return useRepoQuery(keys.reading.chapterDone(bookId, chapter), (r) => r.reading.chapterDone(bookId, chapter), options);
}

export function useFinishedSummary(bookId: BookId, options?: Opts<FinishedSummary>) {
  return useRepoQuery(keys.reading.finished(bookId), (r) => r.reading.finishedSummary(bookId), options);
}

export function useDailyPart(bookId: BookId, options?: Opts<DailyPart | null>) {
  return useRepoQuery(keys.reading.dailyPart(bookId), (r) => r.reading.dailyPart(bookId), options);
}

export function useSetDailyPartsMutation() {
  return useRepoMutation('reading.setDailyParts', (r, v: { readonly bookId: BookId; readonly on: boolean }) =>
    r.reading.setDailyParts(v.bookId, v.on),
  );
}

export function useRecordPageTurnMutation() {
  // kept on the phone while offline, counted on the day it was read once sent (UI review)
  return useRepoMutation('reading.recordPageTurn', (_r, v: { readonly bookId: BookId; readonly canonicalPage: number }) =>
    appOutbox().recordPageTurn(v.bookId, v.canonicalPage),
  );
}

export function useSavePositionMutation() {
  return useRepoMutation('reading.savePosition', (_r, v: { readonly bookId: BookId; readonly positionOffset: number }) =>
    appOutbox().savePosition(v.bookId, v.positionOffset),
  );
}

// notes

export function useNotesForBook(bookId: BookId, options?: Opts<NotesForReader>) {
  return useRepoQuery(keys.note.forBook(bookId), (r) => r.note.forBook(bookId), options);
}

export function useAddNoteMutation() {
  return useRepoMutation('note.add', (r, note: NewNote) => r.note.add(note));
}

export function useNoteKudosMutation() {
  return useRepoMutation('note.setKudos', (r, v: { readonly id: NoteId; readonly given: boolean }) =>
    r.note.setKudos(v.id, v.given),
  );
}

// words

export function useWordLookup(word: string, options?: Opts<DictionaryEntry>) {
  return useRepoQuery(keys.word.lookup(word), (r) => r.word.lookup(word), options);
}

export function useSavedWords(options?: Opts<SavedWord[]>) {
  return useRepoQuery(keys.word.saved(), (r) => r.word.listSaved(), options);
}

export function useSaveWordMutation() {
  return useRepoMutation('word.save', (r, v: { readonly word: string; readonly bookId: BookId; readonly page: number }) =>
    r.word.save(v.word, v.bookId, v.page),
  );
}

export function useRemoveWordMutation() {
  return useRepoMutation('word.remove', (r, word: string) => r.word.remove(word));
}

export function useRateWordMutation() {
  return useRepoMutation(
    'word.rate',
    (r, v: { readonly word: string; readonly rating: Exclude<WordRating, 'saved'> }) => r.word.rate(v.word, v.rating),
  );
}
