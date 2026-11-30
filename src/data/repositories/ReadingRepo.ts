import type {
  BookId,
  ChapterDoneSummary,
  DailyPart,
  Instant,
  FinishedSummary,
  ReaderPosition,
  ReadingState,
  TodaySummary,
} from '@/domain';

/** Reading progress and the day's reading (Requirements 27, 37, 40.2, 45). */
export interface ReadingRepo {
  /**
   * The first turn past the end of a Canonical_Page: records the new Furthest_Page and adds the page to
   * today's pages read (37.9). Rejects `invalid_input` for a page outside the book. `readAt` is when
   * the page was read, for a turn kept on the phone while offline: its pages count on that day, taken
   * within the last 7 days and never later than now (`turnMoment`); the page turn's moment otherwise.
   */
  recordPageTurn(bookId: BookId, canonicalPage: number, readAt?: Instant): Promise<ReadingState>;
  /** Saves the character offset of the shown Screen_Page (37.10). */
  savePosition(bookId: BookId, positionOffset: number): Promise<ReadingState>;
  getState(bookId: BookId): Promise<ReadingState>;
  /** The User's place in every book started. */
  listStates(): Promise<ReadingState[]>;
  todaySummary(): Promise<TodaySummary>;
  /** Friends and their Canonical_Pages in this book, for the Contents_Screen chapters (40.2). */
  friendsInBook(bookId: BookId): Promise<ReaderPosition[]>;
  /** The Chapter_Done_Screen (45.1). */
  chapterDone(bookId: BookId, chapter: number): Promise<ChapterDoneSummary>;
  /** The Finished_Screen's card (45.6, 45.7). */
  finishedSummary(bookId: BookId): Promise<FinishedSummary>;
  /** Turns Daily parts on or off for one book (UI review). */
  setDailyParts(bookId: BookId, on: boolean): Promise<ReadingState>;
  /** Today's part of the book, or null while Daily parts are off for it. */
  dailyPart(bookId: BookId): Promise<DailyPart | null>;
}
