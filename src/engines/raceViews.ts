/**
 * What the Races group's screens compute from a race and the league (Requirements 47 to 49).
 *
 * - Standings (47.1, 49.1): readers who finished first, by finish date, then by Race_Position.
 * - Track shares (27.11, 47.1): a page as a share of the book's P pages.
 * - "Set a checkpoint" (47.3): the readers behind the User and the pages {a} to {b} the Write_Screen
 *   offers (the first and last page of its passages, "pages 100 to 112" in Seed_Data).
 * - Lengths (48.2): "{⌈P / 14⌉} pages a day", "{⌈P / 28⌉} pages a day".
 * - The league (49.5 to 49.7): the rows shown, the "···" rows where ranks are skipped and the lines
 *   after rank 10 ("Top 10 move up") and rank 25 ("Bottom 5 drop"), and the Races_Screen's three rows.
 * - The dates of these screens: "Sunday", "2 April", "31 Mar", "Monday at 09:00".
 *
 * Pure: no React or React Native import.
 */
import type { Passage } from '../domain/checkpoints';
import { LEAGUE_LADDER, type LeagueName, type LeagueRow, type Race, type RaceReader } from '../domain/races';
import type { Instant, ISODate } from '../domain/time';

// standings

/** The User among a race's readers: the reader pictured by the User's own face (`.av.face`). */
export const isUser = (r: RaceReader): boolean => r.reader.avatar.kind === 'self';

export interface RaceStanding {
  readonly rank: number;
  readonly entry: RaceReader;
  readonly you: boolean;
}

/** The race's readers in finishing order: finishers by date, then by Race_Position (ties keep their order). */
export function raceStandings(race: Pick<Race, 'readers'>): RaceStanding[] {
  const order = race.readers.map((entry, i) => ({ entry, i }));
  order.sort((a, b) => {
    const fa = a.entry.finishedOn;
    const fb = b.entry.finishedOn;
    if (fa !== undefined && fb === undefined) return -1;
    if (fa === undefined && fb !== undefined) return 1;
    if (fa !== undefined && fb !== undefined && fa !== fb) return fa < fb ? -1 : 1;
    return b.entry.racePosition - a.entry.racePosition || a.i - b.i;
  });
  return order.map(({ entry }, k) => ({ rank: k + 1, entry, you: isUser(entry) }));
}

/** The User's place in the standings, or `null` when the User is not racing. */
export function placeOf(standings: readonly RaceStanding[]): number | null {
  return standings.find((s) => s.you)?.rank ?? null;
}

/** A page as a share of the book's pages, 0 to 100 (the fill, pins and markers of a Track). */
export function trackShare(page: number, pages: number): number {
  if (!(pages > 0)) return 0;
  return Math.min(100, Math.max(0, (100 * page) / pages));
}

/** Finished races the User came first in ("{w} won of {n}", 47.4). */
export function racesWon(races: readonly Pick<Race, 'readers'>[]): number {
  return races.filter((race) => placeOf(raceStandings(race)) === 1).length;
}

// set a checkpoint

/** The readers of the race whose Furthest_Page is behind the User's (47.3, 44.2). */
export function readersBehind(race: Pick<Race, 'readers'>): number {
  const me = race.readers.find(isUser);
  if (me === undefined) return 0;
  return race.readers.filter((r) => !isUser(r) && r.furthestPage < me.furthestPage).length;
}

/** The first running race with at least one reader behind the User, for the "Set a checkpoint" panel. */
export function checkpointRace<R extends Pick<Race, 'readers' | 'state'>>(races: readonly R[]): R | null {
  return races.find((race) => race.state === 'running' && readersBehind(race) > 0) ?? null;
}

/** The pages the Write_Screen's passages cover, first to last, or `null` when it offers none. */
export function passageSpan(passages: readonly Passage[]): Passage | null {
  if (passages.length === 0) return null;
  return {
    from: Math.min(...passages.map((p) => p.from)),
    to: Math.max(...passages.map((p) => p.to)),
  };
}

// the track's checkpoints

/** The most Checkpoint markers a Track shows, so the groove stays readable at the design's size. */
export const TRACK_MARKER_MAX = 10;
/**
 * The least distance between two shown markers, as a share of the book: a full-size diamond is about
 * 13 pt across on a groove of about 340 pt, so 7 % leaves a clear gap (device review, 30 Nov: a
 * checkpoint every 20 pages still packed ten diamonds edge to edge).
 */
export const TRACK_MARKER_GAP = 0.07;

/** Whether a reader still has the Checkpoint on `page` ahead (or is held at it). */
function stillAhead(r: Pick<RaceReader, 'racePosition' | 'heldAt' | 'finishedOn'>, page: number): boolean {
  if (r.finishedOn !== undefined) return false;
  return page > r.racePosition || r.heldAt === page;
}

export interface TrackMarkerOptions {
  /** The book's pages; with it, shown markers keep `gap` of the book apart. */
  readonly pages?: number;
  readonly max?: number;
  readonly gap?: number;
  readonly you?: (r: RaceReader) => boolean;
}

/**
 * The Checkpoint pages a Track shows: only those some racer still has ahead, at most `max`, and (given
 * the book's pages) none closer than `gap` of the book to another. Every racer's next Checkpoint comes
 * first (the User's before anyone's) and is shown even when close to another; then the ones a racer is
 * closest to, where there is room. Returned in page order, each page once.
 */
export function trackMarkers(race: Pick<Race, 'readers' | 'markers'>, options: TrackMarkerOptions = {}): number[] {
  const { pages, max = TRACK_MARKER_MAX, gap = TRACK_MARKER_GAP, you = isUser } = options;
  const racers = race.readers.filter((r) => r.finishedOn === undefined);
  const ahead = [...new Set(race.markers.map((m) => m.page))]
    .filter((page) => racers.some((r) => stillAhead(r, page)))
    .sort((a, b) => a - b);
  const room = pages !== undefined && pages > 0 ? gap * pages : 0;
  const chosen: number[] = [];
  const clear = (page: number) => chosen.every((c) => Math.abs(c - page) >= room);
  // each racer's next Checkpoint, the User's first
  for (const r of [...racers.filter(you), ...racers.filter((r) => !you(r))]) {
    const next = ahead.find((page) => stillAhead(r, page));
    if (next !== undefined && chosen.length < max && !chosen.includes(next)) chosen.push(next);
  }
  // then the ones closest ahead of a racer, the ones being approached, where there is room
  const approach = (page: number) =>
    Math.min(...racers.filter((r) => stillAhead(r, page)).map((r) => page - r.racePosition));
  for (const page of ahead.filter((p) => !chosen.includes(p)).sort((a, b) => approach(a) - approach(b) || a - b)) {
    if (chosen.length >= max) break;
    if (clear(page)) chosen.push(page);
  }
  return chosen.sort((a, b) => a - b);
}

// lengths

/** "{⌈P / days⌉} pages a day" (48.2). */
export function pagesPerDay(pages: number, days: number): number {
  return Math.ceil(pages / days);
}

// the league

/** "Top 10 move up to {next league}" (49.7). */
export const LEAGUE_MOVE_UP = 10;
/** "Bottom 5 drop to {previous league}" (49.7). */
export const LEAGUE_DROP = 5;
/** Ranks 1 to 3 always show (49.6). */
export const LEAGUE_PODIUM = 3;

export type LeagueLine =
  | { readonly kind: 'row'; readonly row: LeagueRow }
  | { readonly kind: 'gap'; readonly after: number }
  | { readonly kind: 'up'; readonly to: LeagueName }
  | { readonly kind: 'down'; readonly to: LeagueName };

/** The league above and below `name` on the ladder Paper › Cloth › Leather › Gilt, where there is one. */
export function ladderNeighbours(name: LeagueName): { readonly up: LeagueName | null; readonly down: LeagueName | null } {
  const at = LEAGUE_LADDER.indexOf(name);
  return { up: LEAGUE_LADDER[at + 1] ?? null, down: at > 0 ? LEAGUE_LADDER[at - 1] : null };
}

/** The ranks the League_Screen shows (49.6): 1 to 3, the User and the ranks next to them, friends, 10, 11, 25 and 26. */
export function shownRanks(rows: readonly LeagueRow[]): Set<number> {
  const size = rows.length;
  const dropAt = size - LEAGUE_DROP;
  const shown = new Set<number>([LEAGUE_MOVE_UP, LEAGUE_MOVE_UP + 1, dropAt, dropAt + 1]);
  for (let r = 1; r <= LEAGUE_PODIUM; r++) shown.add(r);
  for (const row of rows) {
    if (row.you) [row.rank - 1, row.rank, row.rank + 1].forEach((r) => shown.add(r));
    if (row.friend) shown.add(row.rank);
  }
  return shown;
}

/**
 * The League_Screen's list (49.5 to 49.7): the shown rows by rank, a "···" row wherever ranks are
 * skipped, and the move-up line after rank 10 and the drop line after rank 25 (when the ladder has a
 * league above or below).
 */
export function leagueLines(rows: readonly LeagueRow[], name: LeagueName): LeagueLine[] {
  const shown = shownRanks(rows);
  const { up, down } = ladderNeighbours(name);
  const dropAt = rows.length - LEAGUE_DROP;
  const out: LeagueLine[] = [];
  let last = 0;
  for (const row of [...rows].sort((a, b) => a.rank - b.rank)) {
    if (!shown.has(row.rank)) continue;
    if (row.rank > last + 1) out.push({ kind: 'gap', after: last });
    out.push({ kind: 'row', row });
    if (row.rank === LEAGUE_MOVE_UP && up !== null) out.push({ kind: 'up', to: up });
    if (row.rank === dropAt && down !== null) out.push({ kind: 'down', to: down });
    last = row.rank;
  }
  return out;
}

/** The User's league row with the rows directly above and below (47.5). */
export function leagueNeighbourRows(rows: readonly LeagueRow[]): LeagueRow[] {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  const at = sorted.findIndex((row) => row.you);
  if (at === -1) return [];
  return sorted.slice(Math.max(0, at - 1), at + 2);
}

// words and dates

const COUNT_WORDS = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
] as const;

/** A count written as a word at the start of a sentence ("Two readers are behind you", 47.3); digits above twenty. */
export function countWord(n: number): string {
  return Number.isInteger(n) && n >= 0 && n < COUNT_WORDS.length ? COUNT_WORDS[n] : String(n);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

function dateParts(day: ISODate): { readonly y: number; readonly m: number; readonly d: number } {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m, d };
}

/** The name of a weekday, 0 for Sunday ("Due Sunday", "They meet on Sundays", 50.2, 52.1). */
export function weekdayName(day: number): string {
  return WEEKDAYS[((day % 7) + 7) % 7];
}

/** The weekday of a calendar date, "Sunday" ("ends Sunday", 47.1). */
export function weekdayOf(day: ISODate): string {
  const { y, m, d } = dateParts(day);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** "2 April" ("ended 2 April", 47.4, 49.1; "Pressed on 31 March"). */
export function dayMonth(day: ISODate): string {
  const { m, d } = dateParts(day);
  return `${d} ${MONTHS[m - 1]}`;
}

/** "31 Mar", a finish date in the final standings (49.1). */
export function dayMonthShort(day: ISODate): string {
  const { m, d } = dateParts(day);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

/** The local weekday and time of an instant, "Monday" and "09:00" ("The week ends Monday at 09:00", 49.4). */
export function weekdayAndTime(at: Instant): { readonly day: string; readonly time: string } {
  const date = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { day: WEEKDAYS[date.getDay()], time: `${pad(date.getHours())}:${pad(date.getMinutes())}` };
}
