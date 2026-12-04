/**
 * ReadingRepo on the Mock_Backend (Requirements 27, 37, 40.2, 45).
 *
 * The first turn past the end of a Canonical_Page records the new Furthest_Page and adds the
 * pages to today's pages read (37.9), which also counts toward the daily goal and the Lit_Day
 * (28.1), the read-together quest (29.1) and the User's race standings (41.8). The graph holds no
 * timing of the Reader_Screen, so each new page adds the current Reading_Pace in active minutes.
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import type {
    BookId,
    ChapterDoneSummary,
    DailyPart,
    DailyQuestKind,
    FinishedSummary,
    Instant,
    ReaderPosition,
    ReadingState,
    SealBadge,
    TodaySummary,
} from '@/domain';
import { daysBetween, nextLocalMidnight, startOfLocalDay, toISODate } from '@/engines/calendarDay';
import { turnMoment } from '@/engines/offlineReading';
import { locate } from '@/engines/pagination';
import { recordPagesRead } from '@/engines/streak';

import type { ReadingRepo } from '../../repositories';
import { answeredPages, bookCheckpoints, restandUser } from '../checkpointsOf';
import { fail, found, mutate, type MockContext } from '../context';
import {
    catalogueBook,
    dailyQuests,
    friendIds,
    minutesOn,
    pagesOn,
    readerSummary,
    readingPace,
    xpBetween
} from '../derive';
import type { MockGraph } from '../graph';
import { SEAL } from '../seed/seals';

/** The seals pressed by a number of finished books (45.7): "5 books", "10 books", "25 books". */
const FINISHED_COUNT_SEALS: readonly string[] = [SEAL.books5, SEAL.books10, SEAL.books25];

/** The seal this book's finish pressed: the count seal whose target is the finish's place on the Finished shelf. */
function sealOfFinish(g: MockGraph, bookId: BookId): SealBadge | undefined {
  const place = g.library.finished.findIndex((f) => f.bookId === bookId) + 1;
  const seal = g.seals.find((x) => FINISHED_COUNT_SEALS.includes(x.id) && x.target === place);
  return seal === undefined ? undefined : { id: seal.id, emblem: seal.emblem, tone: seal.tone, pressed: true };
}

const blankState = (bookId: BookId): ReadingState => ({ bookId, furthestPage: 0, positionOffset: 0 });

function stateIn(g: MockGraph, bookId: BookId): ReadingState {
  let state = g.reading.find((r) => r.bookId === bookId);
  if (!state) {
    state = blankState(bookId);
    g.reading.push(state);
  }
  return state;
}

/** Adds to the matching entry of a per-day log, or appends a new entry when there is none. */
function addTo<T>(log: T[], match: (e: T) => boolean, make: () => T, add: (e: T) => void): void {
  const entry = log.find(match);
  if (entry) add(entry);
  else log.push(make());
}

/** The first and last Canonical_Page of chapter `n` (1-based) of a Bundled_Book. */
function chapterPages(bookId: BookId, n: number): { from: number; to: number } {
  if (!isBundledBookId(bookId)) fail('not_found', `Book "${bookId}" has no chapters`);
  const book = loadBundledBook(bookId);
  const chapters = book.headings.filter((h) => h.level === 'chapter');
  const heading = found(chapters[n - 1], `Chapter ${n} of "${bookId}"`);
  const pages = book.canonicalOffsets.length - 1;
  const next = chapters[n];
  const from = locate(book.canonicalOffsets, heading.offset);
  const to = next ? Math.max(from, locate(book.canonicalOffsets, next.offset) - 1) : pages;
  return { from, to };
}

/** The reader directly ahead of the User in an unfinished race of the book, with the gap. */
function raceLine(g: MockGraph, bookId: BookId, pagesToday: number): ChapterDoneSummary['race'] {
  for (const race of g.races) {
    if (race.bookId !== bookId || race.state === 'finished') continue;
    const me = race.readers.find((r) => r.reader.id === g.userId);
    if (!me) continue;
    const ahead = race.readers
      .filter((r) => r.racePosition > me.racePosition)
      .sort((a, b) => a.racePosition - b.racePosition)[0];
    if (!ahead) return undefined;
    // The gap before today's pages: the graph keeps no earlier standing.
    const before = Math.max(0, me.racePosition - pagesToday);
    return { ahead: ahead.reader, behind: ahead.racePosition - me.racePosition, behindBefore: ahead.racePosition - before };
  }
  return undefined;
}

export function createReadingRepo(ctx: MockContext): ReadingRepo {
  return {
    async recordPageTurn(bookId: BookId, canonicalPage: number, readAt?: Instant): Promise<ReadingState> {
      const book = catalogueBook(ctx.store.get(), bookId);
      if (!Number.isInteger(canonicalPage) || canonicalPage < 1 || canonicalPage > book.pages) {
        fail('invalid_input', `Page ${canonicalPage} is outside "${bookId}"`);
      }
      // a turn kept offline counts on the day it was read (UI review)
      const now = turnMoment(readAt, ctx.clock.now());
      const today = toISODate(now);
      return mutate(ctx, (g) => {
        const state = stateIn(g, bookId);
        state.lastTurnAt = now;
        const added = Math.max(0, canonicalPage - state.furthestPage);
        if (added > 0) {
          const pace = readingPace(g, today);
          state.furthestPage = canonicalPage;
          addTo(g.pageLog, (l) => l.date === today && l.bookId === bookId, () => ({ date: today, bookId, pages: added }), (l) => {
            l.pages += added;
          });
          addTo(g.activeMinutes, (m) => m.date === today, () => ({ date: today, minutes: added * pace }), (m) => {
            m.minutes += added * pace;
          });
          g.totals.pagesRead += added;
          g.streak = recordPagesRead(g.streak, pagesOn(g, today), ctx.dailyGoal(), now);
          const passed = answeredPages(g, bookId);
          restandUser(g, bookId, canonicalPage, passed, passed);
        }
        if (g.library.reading.includes(bookId)) {
          g.library.reading = [bookId, ...g.library.reading.filter((id) => id !== bookId)];
        }
        return { ...state };
      });
    },

    async savePosition(bookId: BookId, positionOffset: number): Promise<ReadingState> {
      catalogueBook(ctx.store.get(), bookId);
      if (!Number.isInteger(positionOffset) || positionOffset < 0) fail('invalid_input', 'The position is not valid');
      return mutate(ctx, (g) => {
        const state = stateIn(g, bookId);
        state.positionOffset = positionOffset;
        // opening or moving in a book makes it the current book (user, 4 Dec), as a turn does
        state.lastTurnAt = ctx.clock.now();
        if (g.library.reading.includes(bookId)) {
          g.library.reading = [bookId, ...g.library.reading.filter((id) => id !== bookId)];
        }
        return { ...state };
      });
    },

    async getState(bookId: BookId): Promise<ReadingState> {
      const g = ctx.store.get();
      catalogueBook(g, bookId);
      return g.reading.find((r) => r.bookId === bookId) ?? blankState(bookId);
    },

    async listStates(): Promise<ReadingState[]> {
      return ctx.store.get().reading;
    },

    async todaySummary(): Promise<TodaySummary> {
      const g = ctx.store.get();
      const now = ctx.clock.now();
      const today = ctx.clock.today();
      const current = g.reading
        .filter((r) => g.library.reading.includes(r.bookId) && r.lastTurnAt !== undefined)
        .sort((a, b) => (b.lastTurnAt ?? 0) - (a.lastTurnAt ?? 0))[0];
      return {
        date: today,
        pagesRead: pagesOn(g, today),
        currentBookId: current?.bookId ?? null,
        activeMinutes: Math.round(minutesOn(g, today)),
        xpEarned: xpBetween(g, startOfLocalDay(now), nextLocalMidnight(now)),
        readingPace: readingPace(g, today),
      };
    },

    async setDailyParts(bookId: BookId, on: boolean): Promise<ReadingState> {
      catalogueBook(ctx.store.get(), bookId);
      return mutate(ctx, (g) => {
        const state = stateIn(g, bookId);
        state.dailyParts = on;
        return { ...state };
      });
    },

    async dailyPart(bookId: BookId): Promise<DailyPart | null> {
      const g = ctx.store.get();
      const book = catalogueBook(g, bookId);
      const state = g.reading.find((r) => r.bookId === bookId);
      if (state?.dailyParts !== true) return null;
      // The part starts where the reader stood when today began: today's pages in this book come off.
      const today = ctx.clock.today();
      const readToday = g.pageLog.filter((l) => l.date === today && l.bookId === bookId).reduce((n, l) => n + l.pages, 0);
      const start = Math.max(0, state.furthestPage - readToday);
      const from = Math.min(book.pages, start + 1);
      const to = Math.min(book.pages, start + Math.max(1, ctx.dailyGoal()));
      const read = Math.max(0, Math.min(state.furthestPage, to) - start);
      return { bookId, from, to, read, done: state.furthestPage >= to };
    },

    async friendsInBook(bookId: BookId): Promise<ReaderPosition[]> {
      const g = ctx.store.get();
      catalogueBook(g, bookId);
      return friendIds(g).flatMap((id) => {
        const state = g.readerReading[id]?.find((r) => r.bookId === bookId);
        return state && state.furthestPage > 0 ? [{ reader: readerSummary(g, id), page: state.furthestPage }] : [];
      });
    },

    async chapterDone(bookId: BookId, chapter: number): Promise<ChapterDoneSummary> {
      const g = ctx.store.get();
      catalogueBook(g, bookId);
      const now = ctx.clock.now();
      const today = ctx.clock.today();
      const { from, to } = chapterPages(bookId, chapter);
      const inChapter = bookCheckpoints(g, bookId).filter((c) => c.checkpoint.page >= from && c.checkpoint.page <= to);
      const goal = ctx.dailyGoal();
      const questsDone: DailyQuestKind[] = dailyQuests(g, now, goal)
        .filter((q) => q.progress >= q.target)
        .map((q) => q.kind);
      const race = raceLine(g, bookId, pagesOn(g, today, bookId));
      return {
        bookId,
        chapter,
        pagesToday: pagesOn(g, today),
        activeMinutes: Math.round(minutesOn(g, today)),
        checkpointsPassed: inChapter.filter((c) => c.passed).length,
        checkpointsInChapter: inChapter.length,
        xpToday: xpBetween(g, startOfLocalDay(now), nextLocalMidnight(now)),
        questsDone,
        ...(race ? { race } : {}),
      };
    },

    async finishedSummary(bookId: BookId): Promise<FinishedSummary> {
      const g = ctx.store.get();
      const book = catalogueBook(g, bookId);
      const finished = found(
        [...g.library.finished].reverse().find((f) => f.bookId === bookId),
        `A finish of "${bookId}"`
      );
      const firstLogged = g.pageLog.filter((l) => l.bookId === bookId).map((l) => l.date).sort()[0];
      const borrowedOn = g.borrowedOn[bookId] ?? firstLogged ?? finished.finishedOn;
      const checkpoints = bookCheckpoints(g, bookId);
      const race = g.races.find((r) => r.bookId === bookId && r.readers.some((x) => x.reader.id === g.userId));
      const me = race?.readers.find((x) => x.reader.id === g.userId);
      const seal = sealOfFinish(g, bookId);
      return {
        bookId,
        borrowedOn,
        finishedOn: finished.finishedOn,
        pages: book.pages,
        // a book borrowed and finished on one day took 1 day, not 0
        days: Math.max(1, daysBetween(borrowedOn, finished.finishedOn)),
        checkpointsPassed: checkpoints.filter((c) => c.passed).length,
        checkpoints: checkpoints.length,
        ...(race && me ? { racePlace: 1 + race.readers.filter((x) => x.racePosition > me.racePosition).length } : {}),
        ...(seal ? { seal } : {}),
        lastPageNoteLeft: g.notes.some((n) => n.bookId === bookId && n.author === g.userId && n.lastPage === true),
      };
    },
  };
}

