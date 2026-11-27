/**
 * A book's Checkpoints and the User's race standings, shared by the checkpoint, reading and race
 * repositories (41.1 to 41.9).
 *
 * - Automatic Checkpoints come from the Checkpoint_Engine for Bundled_Books (`makeQuestions`); a
 *   book without text has only the Checkpoints friends set.
 * - A friend's Checkpoint replaces the automatic one at its page (41.6).
 * - The User's standing in a race is moved with `raceGate`: pages past an unpassed Checkpoint do
 *   not count (41.8) until it is passed (41.9). The seeded standings carry counts the graph holds no
 *   history for, so a change is applied to them as the difference between the gate before and after.
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import {
    PARAGRAPH_SEPARATOR,
    type BookCheckpoint,
    type BookId,
    type Checkpoint,
    type CheckpointId,
    type RaceReader,
} from '@/domain';
import { makeQuestions } from '@/engines/checkpoints';
import { raceGate } from '@/engines/raceGating';

import { readerSummary } from './derive';
import type { MockGraph } from './graph';

const autoCache = new Map<BookId, readonly Checkpoint[]>();

/** The automatic Checkpoints of a Bundled_Book, in page order; none for other books. */
export function automaticCheckpoints(bookId: BookId): readonly Checkpoint[] {
  const cached = autoCache.get(bookId);
  if (cached) return cached;
  let out: Checkpoint[] = [];
  if (isBundledBookId(bookId)) {
    const book = loadBundledBook(bookId);
    const text = book.paragraphs.join(PARAGRAPH_SEPARATOR);
    out = makeQuestions({ id: bookId, text, canonicalOffsets: book.canonicalOffsets }).map((q) => q.checkpoint);
  }
  autoCache.set(bookId, out);
  return out;
}

/**
 * The book's Checkpoints for the User in page order, a friend's question standing in for the
 * automatic one at its page. Checkpoints the User set are for the readers behind (44.8), not the User.
 */
export function checkpointsOf(g: MockGraph, bookId: BookId): Checkpoint[] {
  // "Friends can set checkpoints for me" off: friends' questions skip the User; the book's own stay (UI review)
  const friendsMay = g.settings.privacy.friendsSetCheckpoints;
  const set = friendsMay ? g.checkpoints.all.filter((c) => c.bookId === bookId && c.setBy !== g.userId) : [];
  const byPage = new Map<number, Checkpoint>();
  for (const c of automaticCheckpoints(bookId)) byPage.set(c.page, c);
  for (const c of set) if (!byPage.get(c.page)?.setBy) byPage.set(c.page, c);
  return [...byPage.values()].sort((a, b) => a.page - b.page);
}

export function findCheckpoint(g: MockGraph, id: CheckpointId): Checkpoint | undefined {
  const set = g.checkpoints.all.find((c) => c.id === id);
  if (set) return set;
  const bookId = id.split(':auto:')[0];
  return automaticCheckpoints(bookId).find((c) => c.id === id);
}

export function passedIds(g: MockGraph): Set<CheckpointId> {
  return new Set(g.checkpoints.answered.filter((a) => a.right).map((a) => a.id));
}

export function bookCheckpoints(g: MockGraph, bookId: BookId): BookCheckpoint[] {
  const passed = passedIds(g);
  return checkpointsOf(g, bookId).map((checkpoint) => ({ checkpoint, passed: passed.has(checkpoint.id) }));
}

/** The pages of the book's Checkpoints the User has passed by answering. */
export function answeredPages(g: MockGraph, bookId: BookId): number[] {
  const passed = passedIds(g);
  return checkpointsOf(g, bookId)
    .filter((c) => passed.has(c.id))
    .map((c) => c.page);
}

/**
 * Pages a standing has already counted: every Checkpoint below its Race_Position, and the one at it
 * when nothing holds the reader.
 */
function countedPages(was: RaceReader, pages: readonly number[]): number[] {
  return pages.filter((p) => p < was.racePosition || (was.heldAt === undefined && p <= was.racePosition));
}

/** A standing after the reader's Furthest_Page or passed Checkpoints change. */
export function restand(
  was: RaceReader,
  furthest: number,
  pages: readonly number[],
  passedBefore: readonly number[],
  passedAfter: readonly number[]
): RaceReader {
  const counted = countedPages(was, pages);
  const before = raceGate(was.furthestPage, pages, [...counted, ...passedBefore]);
  const after = raceGate(furthest, pages, [...counted, ...passedAfter]);
  const rest: RaceReader = { ...was };
  delete rest.heldAt;
  return {
    ...rest,
    furthestPage: after.furthestPage,
    racePosition: after.racePosition,
    checkpointsPassed: Math.max(0, was.checkpointsPassed + after.checkpointsPassed - before.checkpointsPassed),
    checkpointsMet: Math.max(0, was.checkpointsMet + after.checkpointsMet - before.checkpointsMet),
    ...(after.heldAt === undefined ? {} : { heldAt: after.heldAt }),
  };
}

/** The User's standing on joining or starting a race of the book, from their Furthest_Page (41.8). */
export function userStanding(g: MockGraph, bookId: BookId): RaceReader {
  const furthest = g.reading.find((r) => r.bookId === bookId)?.furthestPage ?? 0;
  const pages = checkpointsOf(g, bookId).map((c) => c.page);
  return { reader: readerSummary(g, g.userId), ...raceGate(furthest, pages, answeredPages(g, bookId)) };
}

/** Moves the User's standing in every unfinished race of the book. */
export function restandUser(
  g: MockGraph,
  bookId: BookId,
  furthest: number,
  passedBefore: readonly number[],
  passedAfter: readonly number[]
): void {
  const pages = checkpointsOf(g, bookId).map((c) => c.page);
  for (const race of g.races) {
    if (race.bookId !== bookId || race.state === 'finished') continue;
    race.readers = race.readers.map((r) =>
      r.reader.id === g.userId ? restand(r, furthest, pages, passedBefore, passedAfter) : r
    );
  }
}
