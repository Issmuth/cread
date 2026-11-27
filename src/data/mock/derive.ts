/**
 * Values the mock repositories derive from the graph rather than store (see `graph.ts`): reader
 * summaries, the day's pages, minutes and XP, Reading_Pace, friendship and the league ranking.
 */
import type {
    BookId,
    CatalogueBook,
    DailyQuest,
    Instant,
    ISODate,
    LeagueStanding,
    ReaderId,
    ReaderSummary,
} from '@/domain';
import { addDays, nextLocalMidnight, startOfLocalDay, toISODate } from '@/engines/calendarDay';

import { fail, found } from './context';
import type { LeagueRowRecord, MockGraph } from './graph';

/** Reading_Pace when no page was read in the last 7 days (Glossary). */
export const DEFAULT_READING_PACE = 1.5;
/** The days Reading_Pace looks back over, today included. */
export const PACE_DAYS = 7;

export function readerSummary(g: MockGraph, id: ReaderId): ReaderSummary {
  const r = found(
    g.readers.find((x) => x.id === id),
    `Reader "${id}"`
  );
  return { id: r.id, name: r.name, avatar: r.avatar };
}

export function catalogueBook(g: MockGraph, id: BookId): CatalogueBook {
  return found(
    g.catalogue.find((b) => b.id === id),
    `Book "${id}"`
  );
}

/** Canonical_Pages added on a local day, in every book or one. */
export function pagesOn(g: MockGraph, date: ISODate, bookId?: BookId): number {
  return g.pageLog
    .filter((l) => l.date === date && (bookId === undefined || l.bookId === bookId))
    .reduce((n, l) => n + l.pages, 0);
}

export function minutesOn(g: MockGraph, date: ISODate): number {
  return g.activeMinutes.filter((m) => m.date === date).reduce((n, m) => n + m.minutes, 0);
}

/** XP earned between two instants, `[from, to)`. */
export function xpBetween(g: MockGraph, from: number, to: number): number {
  return g.xpLog.filter((x) => x.at >= from && x.at < to).reduce((n, x) => n + x.xp, 0);
}

/** Active minutes per page over the last 7 days, or 1.5 when no page was read (Glossary). */
export function readingPace(g: MockGraph, today: ISODate): number {
  const days = new Set(Array.from({ length: PACE_DAYS }, (_, i) => addDays(today, -i)));
  const pages = g.pageLog.filter((l) => days.has(l.date)).reduce((n, l) => n + l.pages, 0);
  if (pages === 0) return DEFAULT_READING_PACE;
  const minutes = g.activeMinutes.filter((m) => days.has(m.date)).reduce((n, m) => n + m.minutes, 0);
  // Rounded to thousandths so sums of seeded fractions read as the pace they were seeded with.
  return Math.round((minutes / pages) * 1000) / 1000;
}

export function isFriend(g: MockGraph, id: ReaderId): boolean {
  return g.friendships.some(
    ([a, b]) => (a === g.userId && b === id) || (b === g.userId && a === id)
  );
}

/** The User's friends, without blocked readers. */
export function friendIds(g: MockGraph): ReaderId[] {
  const ids = g.friendships.flatMap(([a, b]) => (a === g.userId ? [b] : b === g.userId ? [a] : []));
  return [...new Set(ids)].filter((id) => !g.blocked.includes(id));
}

/** League rows by weekly XP, highest first; equal XP keeps the stored order (49.5). */
export function rankedLeague(g: MockGraph): LeagueRowRecord[] {
  return g.league.rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => b.row.xp - a.row.xp || a.i - b.i)
    .map(({ row }) => row);
}

export function userRank(g: MockGraph): number {
  const rank = rankedLeague(g).findIndex((r) => r.readerId === g.userId) + 1;
  if (rank === 0) fail('not_found', 'The User is in no league');
  return rank;
}

/** Checkpoints the User passed since the last local midnight. */
export function checkpointsPassedToday(g: MockGraph, now: Instant): number {
  const from = startOfLocalDay(now);
  const to = nextLocalMidnight(now);
  return g.checkpoints.answered.filter((a) => a.right && a.at >= from && a.at < to).length;
}

/** The three daily quests, counted since the last local midnight (29.1). */
export function dailyQuests(g: MockGraph, now: Instant, dailyGoal: number): DailyQuest[] {
  const today = toISODate(now);
  const together = g.quests.readTogether;
  return [
    { kind: 'readGoal', progress: pagesOn(g, today), target: dailyGoal },
    { kind: 'passCheckpoint', progress: checkpointsPassedToday(g, now), target: 1 },
    (() => {
      // both readers' pages count; the partner's are only today's
      const self = pagesOn(g, today);
      const partner = together.on === today ? (together.partnerProgress ?? Math.max(0, together.progress - self)) : 0;
      return {
        kind: 'readTogether' as const,
        progress: self + partner,
        target: together.target,
        partner: readerSummary(g, together.partner),
        selfProgress: self,
        partnerProgress: partner,
      };
    })(),
  ];
}

/** "7th of 30 this week" (27.1). */
export function leagueStanding(g: MockGraph): LeagueStanding {
  return { league: g.league.name, rank: userRank(g), size: g.league.rows.length };
}

/** Adds XP the User earned now: to the XP_Balance, the weekly league XP and the day's log. */
export function addXp(g: MockGraph, xp: number, at: number): void {
  if (xp <= 0) return;
  g.streak.xpBalance += xp;
  const row = g.league.rows.find((r) => r.readerId === g.userId);
  if (row) row.xp += xp;
  g.xpLog.push({ at, xp });
}
