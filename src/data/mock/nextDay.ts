/**
 * The Screen_Gallery's "Next day" (UI review): moves the pinned Mock_Clock on a day and lets the
 * other readers live that day, so races, set Checkpoints, swaps and read-along dates can be seen
 * playing out. Deterministic for a given rng.
 *
 * - Friends read 10 to 25 pages of the book they read last, pass the Checkpoints they reach, and earn
 *   league XP for them; their standings in running races follow.
 * - Invited friends join a race that is waiting for them.
 * - The read-together partner reads their share of the day.
 * - In an open swap where the User has confirmed receiving the other reader's book, the other reader
 *   confirms receiving the User's.
 */
import type { Instant } from '@/domain';
import { handover } from '@/engines/exchangeRules';
import { raceGate } from '@/engines/raceGating';

import { checkpointsOf } from './checkpointsOf';
import { commit, rulesState } from './exchangeState';
import type { MockGraph } from './graph';
import { catalogueBook, readerSummary } from './derive';

/** A day, in milliseconds. */
export const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_PAGES = 10;
const MAX_PAGES = 25;
/** League XP a friend earns per page read. */
const XP_PER_PAGE = 2;

export function liveADay(g: MockGraph, now: Instant, today: string, rng: () => number): void {
  const pagesFor = () => MIN_PAGES + Math.floor(rng() * (MAX_PAGES - MIN_PAGES + 1));

  // friends read
  for (const [readerId, states] of Object.entries(g.readerReading)) {
    const open = states.filter((s) => s.finishedOn === undefined && s.furthestPage > 0).sort((a, b) => (b.lastTurnAt ?? 0) - (a.lastTurnAt ?? 0));
    const state = open[0];
    if (state === undefined) continue;
    const pages = catalogueBook(g, state.bookId).pages;
    const read = Math.min(pagesFor(), Math.max(0, pages - state.furthestPage));
    state.furthestPage += read;
    state.lastTurnAt = now;
    const row = g.league.rows.find((r) => r.readerId === readerId);
    if (row) row.xp += read * XP_PER_PAGE;
    // their place in running races of the book: they pass what they reach
    for (const race of g.races) {
      if (race.state !== 'running' || race.bookId !== state.bookId) continue;
      const pagesAt = checkpointsOf(g, race.bookId).map((c) => c.page);
      race.readers = race.readers.map((r) =>
        r.reader.id === readerId ? { ...r, ...raceGate(state.furthestPage, pagesAt, pagesAt.filter((p) => p <= state.furthestPage)) } : r
      );
    }
  }

  // invited friends join a waiting race
  for (const race of g.races) {
    if (race.state !== 'waiting' || race.invited.length === 0) continue;
    const joining = race.invited.filter((r) => r.id !== g.userId);
    if (joining.length === 0) continue;
    const pagesAt = checkpointsOf(g, race.bookId).map((c) => c.page);
    for (const who of joining) {
      const furthest = g.readerReading[who.id]?.find((s) => s.bookId === race.bookId)?.furthestPage ?? 0;
      const gate = raceGate(furthest, pagesAt, pagesAt.filter((p) => p <= furthest));
      race.readers.push({ reader: readerSummary(g, who.id), ...gate, startPage: gate.racePosition, joinedOn: today });
    }
    race.invited = race.invited.filter((r) => r.id === g.userId);
    race.state = 'running';
    race.startedOn = today;
    const days = race.length === 'twoWeeks' ? 14 : race.length === 'fourWeeks' ? 28 : undefined;
    if (days !== undefined) race.endsOn = new Date(now + days * DAY_MS).toISOString().slice(0, 10);
  }

  // the read-together partner's share
  g.quests.readTogether = { ...g.quests.readTogether, on: today, partnerProgress: pagesFor() };

  // the other reader confirms receiving the User's book once the User has theirs
  for (const swap of g.exchange.swaps) {
    if (swap.state !== 'open') continue;
    const userIsA = swap.a === g.userId;
    const userGot = userIsA ? swap.handover.b : swap.handover.a;
    const theyGot = userIsA ? swap.handover.a : swap.handover.b;
    if (userGot && !theyGot) commit(g, handover(rulesState(g), { swapId: swap.id, giver: g.userId }, now));
  }
}
