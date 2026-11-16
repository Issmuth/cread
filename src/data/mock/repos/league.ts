/** LeagueRepo on the Mock_Backend (Requirements 27.1, 47.5, 49.4 to 49.7): ranks by weekly XP (49.5). */
import type { League, LeagueStanding } from '@/domain';

import type { LeagueRepo } from '../../repositories';
import type { MockContext } from '../context';
import { isFriend, leagueStanding, rankedLeague, readerSummary } from '../derive';

export function createLeagueRepo(ctx: MockContext): LeagueRepo {
  return {
    async getStanding(): Promise<LeagueStanding> {
      return leagueStanding(ctx.store.get());
    },

    async getLeague(): Promise<League> {
      const g = ctx.store.get();
      return {
        name: g.league.name,
        weekEndsAt: g.league.weekEndsAt,
        rows: rankedLeague(g).map((row, i) => ({
          rank: i + 1,
          reader: readerSummary(g, row.readerId),
          xp: row.xp,
          you: row.readerId === g.userId,
          friend: isFriend(g, row.readerId),
        })),
      };
    },
  };
}
