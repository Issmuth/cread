/** Daily quests, the weekly hunt and the month seal quest (Requirement 29). */
import type { BookId } from './bundledBook';
import type { HuntLineId } from './ids';
import type { ReaderSummary } from './readers';

/** "Read {goal} pages", "Pass one checkpoint" and "Read 60 pages with {partner}" (29.1). */
export type DailyQuestKind = 'readGoal' | 'passCheckpoint' | 'readTogether';

/** One quest row, counted since the last local midnight. */
export interface DailyQuest {
  kind: DailyQuestKind;
  progress: number;
  target: number;
  /** The reader of a `readTogether` quest. */
  partner?: ReaderSummary;
  /** A `readTogether` quest's pages by each side; both count toward the target (UI review). */
  selfProgress?: number;
  partnerProgress?: number;
}

/** A Hunt_Line: one sentence of a Bundled_Book, `[start, end)` in its reading text. */
export interface HuntLine {
  id: HuntLineId;
  bookId: BookId;
  start: number;
  end: number;
  clue: string;
  missHint: string;
  found: boolean;
}

/** The week's hunt: 5 Hunt_Lines and the Current_Hunt_Line (29.2). */
export interface WeeklyHunt {
  lines: HuntLine[];
  currentId: HuntLineId;
}

/** "Read 300 pages in {Month}" (29.3). */
export interface MonthQuest {
  pagesRead: number;
  target: number;
}

export interface QuestBoard {
  daily: DailyQuest[];
  hunt: WeeklyHunt;
  month: MonthQuest;
}
