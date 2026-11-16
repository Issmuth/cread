/**
 * RaceRepo on the Mock_Backend (Requirements 30.3, 41.8, 47 to 49).
 *
 * A new race waits with its invitations out until a reader joins (47.2); joining starts a waiting
 * race on the Mock_Clock's today, ending two or four weeks later or never (48.2). Standings are
 * gated by Checkpoints (41.8, `userStanding`).
 */
import type { NewRace, Race, RaceId, RaceLength, RaceResult } from '@/domain';
import { addDays } from '@/engines/calendarDay';

import type { RaceRepo } from '../../repositories';
import { checkpointsOf, userStanding } from '../checkpointsOf';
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

export function createRaceRepo(ctx: MockContext): RaceRepo {
  return {
    async list(): Promise<Race[]> {
      const g = ctx.store.get();
      return g.races.filter((r) => isMine(g, r));
    },

    async get(id: RaceId): Promise<Race> {
      return raceIn(ctx.store.get(), id);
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
          readers: [userStanding(draft, race.bookId)],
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
        race.readers.push(userStanding(g, race.bookId));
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
