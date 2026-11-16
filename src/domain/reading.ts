/** Reading progress, the day's reading and session ends (Requirements 27, 37, 45). */
import type { BookId } from './bundledBook';
import type { DailyQuestKind } from './quests';
import type { ReaderSummary } from './readers';
import type { SealBadge } from './seals';
import type { Instant, ISODate } from './time';

/** The User's place in one book. */
export interface ReadingState {
  bookId: BookId;
  /** The highest Canonical_Page read past (Furthest_Page). */
  furthestPage: number;
  /** Offset in the reading text of the first character of the saved Screen_Page (37.10). */
  positionOffset: number;
  finishedOn?: ISODate;
  /** The last page turn in this book; the current book is the latest (27.4). */
  lastTurnAt?: Instant;
}

/** Pages added on one local day in one book; they count toward the daily goal (37.9). */
export interface PageTurnLog {
  date: ISODate;
  bookId: BookId;
  pages: number;
}

/** The day's reading on the Mock_Clock, across all books. */
export interface TodaySummary {
  date: ISODate;
  /** Canonical_Pages added today ("read" of 27.3). */
  pagesRead: number;
  /** The book of the latest page turn on the Reading shelf, or null when there is none (27.4). */
  currentBookId: BookId | null;
  /** Minutes of active reading today (45.1). */
  activeMinutes: number;
  xpEarned: number;
  /** Reading_Pace in minutes per page over the last 7 days, 1.5 when no page was read. */
  readingPace: number;
}

/** The Chapter_Done_Screen (45.1). */
export interface ChapterDoneSummary {
  bookId: BookId;
  chapter: number;
  pagesToday: number;
  activeMinutes: number;
  checkpointsPassed: number;
  checkpointsInChapter: number;
  xpToday: number;
  questsDone: DailyQuestKind[];
  /** Set when the book is in a race and a reader is ahead: "{d} pages behind {name}" with "It was {d0}". */
  race?: { ahead: ReaderSummary; behind: number; behindBefore: number };
}

/** The finished Library_Card (45.6, 45.7). */
export interface FinishedSummary {
  bookId: BookId;
  borrowedOn: ISODate;
  finishedOn: ISODate;
  pages: number;
  days: number;
  checkpointsPassed: number;
  checkpoints: number;
  racePlace?: number;
  seal?: SealBadge;
  lastPageNoteLeft: boolean;
}
