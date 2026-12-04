/**
 * Reading offline (UI review). A page turn, a reading position or a finished book that cannot reach the
 * Cread_API is kept in the phone's outbox (`ReadingOutboxDb`) instead of failing, and the screens move at
 * once: the book's furthest page, today's pages and the goal ring, and the streak when the goal is met.
 *
 * The outbox is sent in the order it was kept, once the server answers again (the app coming back
 * online, starting, or returning to the foreground). A page turn carries when it was read, so its pages
 * count on that day. While anything waits, new actions queue behind it, so a turn made online can never
 * count the waiting pages on the wrong day. An action the server refuses for good (a book no longer
 * there) is dropped; one that still cannot reach it stays for the next try.
 */
import type { QueryClient } from '@tanstack/react-query';

import type { NewOutboxRow, ReadingOutboxDb } from '@/data/readingOutbox';
import type { Repositories } from '@/data/repositories';
import { isOfflineError } from '@/data/repositories/errors';
import type { BookId, FinishedBook, Instant, Library, ReadingState, StreakInfo, TodaySummary } from '@/domain';
import { toISODate } from '@/engines/calendarDay';
import { computeStreak, recordPagesRead } from '@/engines/streak';

import { keys } from './keys';

export interface OutboxDeps {
  readonly db: ReadingOutboxDb;
  /** The signed-in account the outbox belongs to, or null to keep nothing (signed out, or the Mock_Backend). */
  readonly owner: () => string | null;
  readonly repositories: () => Promise<Repositories>;
  /** The app's clock (the server's, against the Cread_API). */
  readonly now: () => Instant;
  readonly dailyGoal: () => number;
}

export interface ReadingOutbox {
  recordPageTurn(bookId: BookId, canonicalPage: number): Promise<ReadingState>;
  savePosition(bookId: BookId, positionOffset: number): Promise<ReadingState>;
  markFinished(bookId: BookId): Promise<FinishedBook>;
  /** Sends what waits; resolves when done or when the server is still out of reach. */
  flush(): Promise<void>;
  /** How many actions wait. */
  waiting(): number;
}

/** What the screens read that a sent outbox changes. */
const SYNCED = [keys.reading.all, keys.streak.all, keys.quest.all, keys.profile.all, keys.shelf.all, keys.league.all, keys.race.all];

export function createReadingOutbox(client: QueryClient, deps: OutboxDeps): ReadingOutbox {
  let flushing: Promise<void> | null = null;
  let again = false;

  const waiting = (): number => {
    const owner = deps.owner();
    return owner === null ? 0 : deps.db.list(owner).length;
  };

  /** Runs `online`, or keeps `row` when the server is out of reach or something already waits. */
  async function sendOrKeep<T>(row: NewOutboxRow, online: (r: Repositories) => Promise<T>, kept: () => T): Promise<T> {
    const owner = deps.owner();
    const r = await deps.repositories();
    if (owner === null) return online(r);
    if (waiting() === 0) {
      try {
        return await online(r);
      } catch (error) {
        if (!isOfflineError(error)) throw error;
      }
    }
    deps.db.add(owner, row);
    const value = kept();
    if (waiting() > 0) void flush();
    return value;
  }

  // --- the screens move at once ---------------------------------------------------------------

  function patchState(bookId: BookId, change: (s: ReadingState) => ReadingState): ReadingState {
    const old = client.getQueryData<ReadingState>(keys.reading.state(bookId));
    const next = change(old ?? { bookId, furthestPage: 0, positionOffset: 0 });
    client.setQueryData(keys.reading.state(bookId), next);
    client.setQueryData<ReadingState[]>(keys.reading.states(), (list) =>
      list === undefined ? list : list.some((s) => s.bookId === bookId) ? list.map((s) => (s.bookId === bookId ? next : s)) : [...list, next],
    );
    return next;
  }

  function keptTurn(bookId: BookId, page: number, at: Instant): ReadingState {
    const before = client.getQueryData<ReadingState>(keys.reading.state(bookId))?.furthestPage ?? page - 1;
    const added = Math.max(0, page - before);
    const state = patchState(bookId, (s) => ({ ...s, furthestPage: Math.max(s.furthestPage, page), lastTurnAt: at }));
    if (added === 0) return state;
    const day = toISODate(at);
    const today = client.setQueryData<TodaySummary>(keys.reading.today(), (t) =>
      t === undefined || t.date !== day ? t : { ...t, pagesRead: t.pagesRead + added, currentBookId: bookId },
    );
    if (today !== undefined && today.date === day) {
      client.setQueryData<StreakInfo>(keys.streak.info(), (info) => {
        if (info === undefined || info.litToday) return info;
        const kept = { lit: [...info.lit], frozen: [...info.frozen], freezes: info.freezes, longest: info.longest, xpBalance: info.xpBalance };
        const lit = recordPagesRead(kept, today.pagesRead, deps.dailyGoal(), at);
        return lit === kept ? info : computeStreak(lit, at);
      });
    }
    return state;
  }

  // --- sending ------------------------------------------------------------------------------

  /** One send at a time; asked again while one runs (the app just came online), it runs once more after. */
  function flush(): Promise<void> {
    if (flushing !== null) {
      again = true;
      return flushing;
    }
    flushing = (async () => {
      do {
        again = false;
        await send();
      } while (again);
    })().finally(() => {
      flushing = null;
    });
    return flushing;
  }

  async function send(): Promise<void> {
    const owner = deps.owner();
    if (owner === null) return;
    const rows = deps.db.list(owner);
    if (rows.length === 0) return;
    const r = await deps.repositories();
    let sent = 0;
    for (const row of rows) {
      try {
        if (row.kind === 'turn') await r.reading.recordPageTurn(row.bookId, row.value, row.at);
        else if (row.kind === 'position') await r.reading.savePosition(row.bookId, row.value);
        else await r.shelf.markFinished(row.bookId);
      } catch (error) {
        if (isOfflineError(error)) break; // still out of reach: the rest waits, in order
        // refused for good (the book is gone, already finished): nothing to retry
      }
      deps.db.remove(owner, [row.id]);
      sent += 1;
    }
    if (sent > 0) await Promise.all(SYNCED.map((queryKey) => client.invalidateQueries({ queryKey })));
    // turns kept while this ran go too
    if (sent === rows.length && waiting() > 0) await send();
  }

  return {
    recordPageTurn: (bookId, canonicalPage) => {
      const at = deps.now();
      return sendOrKeep(
        { kind: 'turn', bookId, value: canonicalPage, at },
        (r) => r.reading.recordPageTurn(bookId, canonicalPage),
        () => keptTurn(bookId, canonicalPage, at),
      );
    },
    savePosition: (bookId, positionOffset) => {
      const at = deps.now();
      // the book read (or just opened) is today's book on the Today_Screen at once, online or not; only a
      // book on the Reading shelf can be (a finished book reread is not), as the server decides
      const shelves = client.getQueriesData<Library>({ queryKey: keys.shelf.all });
      const onReading = shelves.every(([, lib]) => lib === undefined || !Array.isArray(lib.reading) || lib.reading.includes(bookId));
      if (onReading)
        client.setQueryData<TodaySummary>(keys.reading.today(), (t) =>
          t === undefined || t.currentBookId === bookId ? t : { ...t, currentBookId: bookId },
        );
      return sendOrKeep(
        { kind: 'position', bookId, value: positionOffset, at },
        (r) => r.reading.savePosition(bookId, positionOffset),
        () => patchState(bookId, (s) => ({ ...s, positionOffset, lastTurnAt: at })),
      );
    },
    markFinished: (bookId) => {
      const at = deps.now();
      return sendOrKeep(
        { kind: 'finished', bookId, value: 0, at },
        (r) => r.shelf.markFinished(bookId),
        () => ({ bookId, finishedOn: toISODate(at) }),
      );
    },
    flush,
    waiting,
  };
}
