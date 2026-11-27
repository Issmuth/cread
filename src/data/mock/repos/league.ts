/**
 * LeagueRepo on the Mock_Backend (Requirements 27.1, 47.5, 49.4 to 49.7): ranks by weekly XP (49.5).
 *
 * UI review: when the week ends (Monday 09:00) the top 10 move up a league and the bottom 5 drop one,
 * weekly XP starts again from nothing, and the week's result waits on the Races_Screen as a card
 * until it is put away; an Inbox line says the same.
 */
import { LEAGUE_LADDER, type League, type LeagueName, type LeagueStanding } from '@/domain';
import { ordinal } from '@/engines/format';

import type { LeagueRepo } from '../../repositories';
import { mutate, type MockContext } from '../context';
import { isFriend, leagueStanding, rankedLeague, readerSummary } from '../derive';
import type { MockGraph } from '../graph';

/** A week, in milliseconds. */
const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Ranks 1 to 10 move up; the last 5 of 30 drop (49.7). */
const MOVE_UP = 10;
const DROP_FROM = 26;

function moved(name: LeagueName, rank: number, xp: number): LeagueName {
  const at = LEAGUE_LADDER.indexOf(name);
  // a week with no XP earns no move up, wherever ties leave the reader (device check: 0 XP went up)
  if (rank <= MOVE_UP && xp > 0) return LEAGUE_LADDER.at(Math.min(LEAGUE_LADDER.length - 1, at + 1)) ?? name;
  if (rank >= DROP_FROM) return LEAGUE_LADDER.at(Math.max(0, at - 1)) ?? name;
  return name;
}

/** Closes every week that has ended by now. True when one closed. */
export function closeWeeks(g: MockGraph, now: number): boolean {
  let closed = false;
  while (now >= g.league.weekEndsAt) {
    const rank = rankedLeague(g).findIndex((r) => r.readerId === g.userId) + 1;
    const from = g.league.name;
    const to = moved(from, rank, g.league.rows.find((r) => r.readerId === g.userId)?.xp ?? 0);
    g.league.lastWeek = { rank, from, to };
    g.league.name = to;
    for (const row of g.league.rows) row.xp = 0;
    g.inbox.push({
      id: `inbox-league-week-${g.league.weekEndsAt}`,
      kind: 'league_move',
      message:
        to === from
          ? [{ text: 'The week is over. You stay in ' }, { text: `${cap(to)} League`, bold: true }, { text: `, ${ordinal(rank)}.` }]
          : [{ text: 'The week is over. You move ' + (LEAGUE_LADDER.indexOf(to) > LEAGUE_LADDER.indexOf(from) ? 'up' : 'down') + ' to ' }, { text: `${cap(to)} League`, bold: true }, { text: '.' }],
      createdAt: g.league.weekEndsAt,
      read: false,
      action: { kind: 'open', style: 'icon', to: { screen: 'league' } },
    });
    g.league.weekEndsAt += WEEK;
    closed = true;
  }
  return closed;
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export function createLeagueRepo(ctx: MockContext): LeagueRepo {
  const current = async (): Promise<MockGraph> => {
    const now = ctx.clock.now();
    if (now < ctx.store.get().league.weekEndsAt) return ctx.store.get();
    return mutate(ctx, (g) => {
      closeWeeks(g, now);
      return g;
    });
  };
  return {
    async getStanding(): Promise<LeagueStanding> {
      return leagueStanding(await current());
    },

    async getLeague(): Promise<League> {
      const g = await current();
      return {
        name: g.league.name,
        weekEndsAt: g.league.weekEndsAt,
        ...(g.league.lastWeek ? { lastWeek: { ...g.league.lastWeek } } : {}),
        rows: rankedLeague(g).map((row, i) => ({
          rank: i + 1,
          reader: readerSummary(g, row.readerId),
          xp: row.xp,
          you: row.readerId === g.userId,
          friend: isFriend(g, row.readerId),
        })),
      };
    },

    async dismissWeekResult(): Promise<void> {
      await mutate(ctx, (g) => {
        delete g.league.lastWeek;
      });
    },
  };
}
