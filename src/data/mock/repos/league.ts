/**
 * LeagueRepo on the Mock_Backend (Requirements 27.1, 47.5, 49.5): this week's global ranking of every
 * reader by weekly XP (UI review: one league, no tiers).
 *
 * The Leaderboard gets the top ten, the readers around the User and the User's friends. When the week
 * ends, weekly XP starts again from nothing and the User's place waits on the Leaderboard as a card until
 * it is put away; an Inbox line says the same.
 */
import type { League, LeagueRow, LeagueStanding } from "@/domain";
import { ordinal } from "@/engines/format";
import { LEAGUE_TOP } from "@/engines/raceViews";

import type { LeagueRepo } from "../../repositories";
import { mutate, type MockContext } from "../context";
import {
  isFriend,
  leagueStanding,
  rankedLeague,
  readerSummary,
} from "../derive";
import type { MockGraph } from "../graph";

/** A week, in milliseconds. */
const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Readers shown above and below the User. */
const AROUND = 2;

/** Closes every week that has ended by now. True when one closed. */
export function closeWeeks(g: MockGraph, now: number): boolean {
  let closed = false;
  while (now >= g.league.weekEndsAt) {
    const rank = rankedLeague(g).findIndex((r) => r.readerId === g.userId) + 1;
    const size = g.league.rows.length;
    g.league.lastWeek = { rank, size };
    for (const row of g.league.rows) row.xp = 0;
    g.inbox.push({
      id: `inbox-league-week-${g.league.weekEndsAt}`,
      kind: "league_move",
      message: [
        { text: "The week is over. You came " },
        { text: ordinal(rank), bold: true },
        { text: ` of ${size} readers.` },
      ],
      createdAt: g.league.weekEndsAt,
      read: false,
      action: { kind: "open", style: "icon", to: { screen: "league" } },
    });
    g.league.weekEndsAt += WEEK;
    closed = true;
  }
  return closed;
}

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
      const ranked = rankedLeague(g);
      const mine = ranked.findIndex((r) => r.readerId === g.userId) + 1;
      const rows = ranked.flatMap((row, i): LeagueRow[] => {
        const rank = i + 1;
        const you = row.readerId === g.userId;
        const friend = isFriend(g, row.readerId);
        const shown =
          rank <= LEAGUE_TOP || Math.abs(rank - mine) <= AROUND || friend;
        return shown
          ? [
              {
                rank,
                reader: readerSummary(g, row.readerId),
                xp: row.xp,
                you,
                friend,
              },
            ]
          : [];
      });
      return {
        rows,
        size: ranked.length,
        weekEndsAt: g.league.weekEndsAt,
        ...(g.league.lastWeek ? { lastWeek: { ...g.league.lastWeek } } : {}),
      };
    },

    async dismissWeekResult(): Promise<void> {
      await mutate(ctx, (g) => {
        delete g.league.lastWeek;
      });
    },
  };
}
