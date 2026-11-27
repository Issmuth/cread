/**
 * RaceRepo on the Mock_Backend (Requirements 30.3, 41.8, 47 to 49).
 *
 * A new race waits with its invitations out until a reader joins (47.2); joining starts a waiting
 * race on the Mock_Clock's today, ending two or four weeks later or never (48.2). Standings are
 * gated by Checkpoints (41.8, `userStanding`).
 *
 * UI review:
 * - Even start: each racer's race pages count from the page they joined on, and every racer covers
 *   the same distance (the pages left for whoever started furthest back).
 * - A racer finishes on covering the distance with every friend-set Checkpoint passed. The first to
 *   finish wins at once; the end date closes the race and ranks the rest by race pages; a race with no
 *   deadline closes when all have finished or 30 days after the winner. Closing records the result.
 * - Ghost pace: a User who joined late is shown where the leader was after as many days.
 */
import type { Race, RaceId, RaceLength, RaceReader, RaceResult, NewRace } from '@/domain';
import { addDays, daysBetween } from '@/engines/calendarDay';

import type { RaceRepo } from '../../repositories';
import { answeredPages, checkpointsOf, userStanding } from '../checkpointsOf';
import { fail, found, mutate, newId, type MockContext } from '../context';
import { catalogueBook, readerSummary } from '../derive';
import type { MockGraph } from '../graph';

/** Days a race runs for each Length (48.2); unset for no deadline. */
export const RACE_DAYS: Readonly<Record<RaceLength, number | undefined>> = {
  twoWeeks: 14,
  fourWeeks: 28,
  noDeadline: undefined,
};

const isMine = (g: MockGraph, race: Race): boolean =>
  race.startedBy === g.userId ||
  race.readers.some((r) => r.reader.id === g.userId) ||
  race.invited.some((r) => r.id === g.userId);

const raceIn = (g: MockGraph, id: RaceId): Race =>
  found(
    g.races.find((r) => r.id === id),
    `Race "${id}"`
  );

/** Days after the winner that a race with no deadline stays open for the others. */
const NO_DEADLINE_GRACE_DAYS = 30;
/** XP for winning a race, on top of 30 per Checkpoint passed. */
const WIN_XP = 100;

/** A racer's race pages: from their own start page with Even start, else their Race_Position. */
export function racePagesOf(race: Race, r: RaceReader): number {
  return race.rules.evenStart ? Math.max(0, r.racePosition - (r.startPage ?? 0)) : r.racePosition;
}

/** The race pages every racer must cover. */
export function distanceOf(g: MockGraph, race: Race): number {
  const pages = catalogueBook(g, race.bookId).pages;
  if (!race.rules.evenStart || race.readers.length === 0) return pages;
  return pages - Math.min(...race.readers.map((r) => r.startPage ?? 0));
}

/** Whether a racer has passed every Checkpoint other racers set in the book (the User's are answered). */
function friendCheckpointsPassed(g: MockGraph, race: Race, r: RaceReader): boolean {
  if (r.reader.id !== g.userId) return true;
  const passed = new Set(answeredPages(g, race.bookId));
  return race.markers.every((m) => m.setBy === undefined || m.setBy === g.userId || passed.has(m.page));
}

/** Finishers in finishing order, then the rest by race pages: the final places. */
function placing(race: Race): RaceReader[] {
  const done = race.readers.filter((r) => r.finishedOn !== undefined).sort((a, b) => (a.finishedOn! < b.finishedOn! ? -1 : a.finishedOn! > b.finishedOn! ? 1 : 0));
  const rest = race.readers.filter((r) => r.finishedOn === undefined).sort((a, b) => racePagesOf(race, b) - racePagesOf(race, a));
  return [...done, ...rest];
}

/** Moves a running race on to today: finishers, the winner, and closing with its result. True if it changed. */
function settle(g: MockGraph, race: Race, today: string): boolean {
  if (race.state !== 'running') return false;
  let changed = false;
  const distance = distanceOf(g, race);
  for (const r of race.readers) {
    if (r.finishedOn === undefined && racePagesOf(race, r) >= distance && friendCheckpointsPassed(g, race, r)) {
      r.finishedOn = today;
      changed = true;
    }
  }
  const first = placing(race)[0];
  if (race.winner === undefined && first?.finishedOn !== undefined) {
    race.winner = first.reader.id;
    changed = true;
  }
  const winnerDone = race.readers.find((r) => r.reader.id === race.winner)?.finishedOn;
  const closes =
    race.endsOn !== undefined
      ? today > race.endsOn
      : race.readers.every((r) => r.finishedOn !== undefined) ||
        (winnerDone !== undefined && daysBetween(winnerDone, today) >= NO_DEADLINE_GRACE_DAYS);
  if (closes) {
    race.state = 'finished';
    race.endedOn = race.endsOn !== undefined && race.endsOn < today ? race.endsOn : today;
    recordResult(g, race);
    changed = true;
  }
  return changed;
}

/** The User's result of a race that has just closed. */
function recordResult(g: MockGraph, race: Race): void {
  if (g.raceResults.some((r) => r.raceId === race.id)) return;
  const order = placing(race);
  const at = order.findIndex((r) => r.reader.id === g.userId);
  if (at < 0) return;
  const me = order[at];
  const place = at + 1;
  g.raceResults.push({
    raceId: race.id,
    place,
    daysFirstToLast: me.finishedOn !== undefined && race.startedOn !== undefined ? daysBetween(race.startedOn, me.finishedOn) : 0,
    xpEarned: 30 * me.checkpointsPassed + (place === 1 ? WIN_XP : 0),
    checkpointsPassed: me.checkpointsPassed,
    questionsSet: g.checkpoints.all.filter((c) => c.bookId === race.bookId && c.setBy === g.userId).length,
  });
}

/** The race as the screens see it: its distance and, for a late-joining User, the ghost. */
function view(g: MockGraph, race: Race, today: string): Race {
  const out: Race = { ...race, distance: distanceOf(g, race) };
  const me = race.readers.find((r) => r.reader.id === g.userId);
  if (race.rules.ghostPace && race.state === 'running' && me?.joinedOn !== undefined && race.startedOn !== undefined && me.joinedOn > race.startedOn) {
    const leader = placing(race)[0];
    const leaderDays = Math.max(1, daysBetween(race.startedOn, today));
    const myDays = daysBetween(me.joinedOn, today);
    // the leader's pace so far, laid over the User's days in the race
    if (leader !== undefined && leader.reader.id !== g.userId) out.ghost = Math.round((racePagesOf(race, leader) / leaderDays) * myDays);
  }
  return out;
}

export function createRaceRepo(ctx: MockContext): RaceRepo {
  return {
    async list(): Promise<Race[]> {
      const today = ctx.clock.today();
      // settle on a copy first, so reading the list writes only when a race has moved on
      const now = ctx.store.get();
      if (now.races.some((r) => r.state === 'running' && settle(structuredClone(now), structuredClone(r), today))) {
        await mutate(ctx, (g) => {
          for (const race of g.races) settle(g, race, today);
        });
      }
      const g = ctx.store.get();
      return g.races.filter((r) => isMine(g, r)).map((r) => view(g, r, today));
    },

    async get(id: RaceId): Promise<Race> {
      const today = ctx.clock.today();
      const g = ctx.store.get();
      return view(g, raceIn(g, id), today);
    },

    async create(race: NewRace): Promise<Race> {
      if (!(race.length in RACE_DAYS)) fail('invalid_input', 'Unknown race length');
      const g = ctx.store.get();
      catalogueBook(g, race.bookId);
      const readers = [...new Set(race.readers)].filter((id) => id !== g.userId);
      if (readers.length === 0) fail('invalid_input', 'No reader is chosen');
      const invited = readers.map((id) => readerSummary(g, id));
      const id = newId(ctx, 'race');
      return mutate(ctx, (draft) => {
        const created: Race = {
          id,
          bookId: race.bookId,
          startedBy: draft.userId,
          length: race.length,
          rules: { ...race.rules },
          state: 'waiting',
          // the creator's race pages count from the page they are on now (Even start)
          readers: [{ ...userStanding(draft, race.bookId), startPage: userStanding(draft, race.bookId).racePosition }],
          invited,
          markers: checkpointsOf(draft, race.bookId).map((c) => (c.setBy ? { page: c.page, setBy: c.setBy } : { page: c.page })),
        };
        draft.races.push(created);
        return created;
      });
    },

    async join(id: RaceId): Promise<Race> {
      const today = ctx.clock.today();
      return mutate(ctx, (g) => {
        const race = raceIn(g, id);
        if (race.readers.some((r) => r.reader.id === g.userId)) return race;
        if (race.state === 'finished') fail('conflict', 'The race is over');
        if (!race.invited.some((r) => r.id === g.userId)) fail('conflict', 'The User is not invited to this race');
        race.invited = race.invited.filter((r) => r.id !== g.userId);
        const mine = userStanding(g, race.bookId);
        race.readers.push({ ...mine, startPage: mine.racePosition, joinedOn: today });
        if (race.state === 'waiting') {
          race.state = 'running';
          race.startedOn = today;
          const days = RACE_DAYS[race.length];
          if (days !== undefined) race.endsOn = addDays(today, days);
        }
        for (const item of g.inbox) {
          if (item.action.kind === 'joinRace' && item.action.raceId === id) item.action.joined = true;
        }
        return race;
      });
    },

    async decline(id: RaceId): Promise<void> {
      await mutate(ctx, (g) => {
        const race = raceIn(g, id);
        race.invited = race.invited.filter((r) => r.id !== g.userId);
        for (const item of g.inbox) {
          if (item.action.kind === 'joinRace' && item.action.raceId === id) item.read = true;
        }
      });
    },

    async result(id: RaceId): Promise<RaceResult> {
      const g = ctx.store.get();
      const race = raceIn(g, id);
      if (race.state !== 'finished') fail('not_found', `Race "${id}" has not finished`);
      return found(
        g.raceResults.find((r) => r.raceId === id),
        `The result of race "${id}"`
      );
    },
  };
}
