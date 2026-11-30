/**
 * What the Today, Streak, Quests and Inbox screens show, derived from repository data and the
 * Mock_Clock (Requirements 27 to 30, 79). Pure: no React or React Native import; every function
 * takes the clock's time as an argument.
 */
import type { DailyQuest, Race, RaceReader, ReaderSummary, StreakInfo } from '../domain';
import type { Instant, ISODate } from '../domain/time';
import { nextLocalMidnight } from './calendarDay';
import { relativeTime } from './format';
import { trackMarkers } from './raceViews';

const HOUR = 3_600_000;

/** The full English month names (29.3 "{Month} seal", 28.17 the calendar header). */
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parts(day: ISODate): [number, number, number] {
  const [y, m, d] = day.split('-').map(Number);
  return [y, m, d];
}

/** "April" for any day of April. */
export function monthName(day: ISODate): string {
  return MONTH_NAMES[parts(day)[1] - 1];
}

/** "3 May": the day number and the full month name (27.6). */
export function dayAndMonth(day: ISODate): { day: number; month: string } {
  const [, m, d] = parts(day);
  return { day: d, month: MONTH_NAMES[m - 1] };
}

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
] as const;

/** A whole number written as an English word ("four", 27.6); digits above twenty. */
export function numberWord(n: number): string {
  return Number.isInteger(n) && n >= 0 && n < NUMBER_WORDS.length ? NUMBER_WORDS[n] : String(n);
}

/** round(100 × p / P), as 13.5 and 27.2 state it; 0 for a book without pages. */
export function percentRead(page: number, pages: number): number {
  return pages > 0 ? Math.round((100 * page) / pages) : 0;
}

/**
 * Minutes to the next Checkpoint (27.3): c is the lowest of `unpassed` above p, and
 * m = max(1, ⌊(c − p) × pace⌋); null when no such Checkpoint exists.
 */
export function minutesToCheckpoint(page: number, unpassed: readonly number[], pace: number): number | null {
  const ahead = unpassed.filter((c) => c > page);
  if (ahead.length === 0) return null;
  const c = Math.min(...ahead);
  return Math.max(1, Math.floor((c - page) * pace));
}

/** Today's pages against the daily goal (27.3, 27.5): the ring's fill, the pages left and whether it is met. */
export interface GoalView {
  readonly read: number;
  readonly goal: number;
  /** min(read, goal) / goal, as a percentage. */
  readonly pct: number;
  /** goal − read, at least 0. */
  readonly left: number;
  readonly met: boolean;
}

export function goalView(read: number, goal: number): GoalView {
  const met = read >= goal;
  return {
    read,
    goal,
    pct: goal > 0 ? (Math.min(read, goal) / goal) * 100 : 100,
    left: Math.max(0, goal - read),
    met,
  };
}

/** A daily quest as its row shows it: the count and bar stop at the target (29.9). */
export interface QuestShown {
  readonly progress: number;
  readonly target: number;
  readonly pct: number;
}

export function questShown(quest: Pick<DailyQuest, 'progress' | 'target'>): QuestShown {
  const progress = Math.min(quest.progress, quest.target);
  return { progress, target: quest.target, pct: quest.target > 0 ? (progress / quest.target) * 100 : 100 };
}

// races

/** The User among a list of readers: the reader pictured by the User's own face (22.10). */
export const isUser = (reader: ReaderSummary): boolean => reader.avatar.kind === 'self';

/** The running race of the User on `bookId`, if any (27.6). */
export function runningRaceOn(races: readonly Race[], bookId: string): Race | undefined {
  return races.find((r) => r.state === 'running' && r.bookId === bookId && r.readers.some((x) => isUser(x.reader)));
}

/** The race readers in descending order of Race_Position; equal positions keep their order (27.2). */
export function byRacePosition(readers: readonly RaceReader[]): RaceReader[] {
  return readers
    .map((reader, i) => ({ reader, i }))
    .sort((a, b) => b.reader.racePosition - a.reader.racePosition || a.i - b.i)
    .map(({ reader }) => reader);
}

/** The note under the Today_Screen's Track (27.11). */
export type RaceNote =
  | { readonly kind: 'lead' }
  | { readonly kind: 'ahead'; readonly name: string; readonly pages: number; readonly checkpoint: number | null };

export function raceNote(race: Race): RaceNote | null {
  const me = race.readers.find((r) => isUser(r.reader));
  if (me === undefined) return null;
  const above = race.readers.filter((r) => r.racePosition > me.racePosition);
  if (above.length === 0) return { kind: 'lead' };
  const next = above.reduce((a, b) => (b.racePosition < a.racePosition ? b : a));
  const set = race.markers
    .filter((m) => m.setBy === next.reader.id && m.page > me.furthestPage)
    .map((m) => m.page);
  return {
    kind: 'ahead',
    name: next.reader.name,
    pages: next.racePosition - me.racePosition,
    checkpoint: set.length > 0 ? Math.min(...set) : null,
  };
}

/** The Track of a race on a book of `pages` Canonical_Pages, as shares of 100 (27.11). */
export interface TrackShares {
  readonly fill: number;
  readonly pins: readonly { readonly reader: ReaderSummary; readonly at: number; readonly me: boolean }[];
  readonly checkpoints: readonly number[];
}

export function trackShares(race: Race, pages: number): TrackShares {
  const share = (page: number) => (pages > 0 ? (100 * page) / pages : 0);
  const me = race.readers.find((r) => isUser(r.reader));
  return {
    fill: me === undefined ? 0 : share(me.racePosition),
    pins: race.readers.map((r) => ({ reader: r.reader, at: share(r.racePosition), me: isUser(r.reader) })),
    // only the Checkpoints someone still has ahead, at most ten (UI review)
    checkpoints: trackMarkers(race, { pages }).map(share),
  };
}

// the feed

/** The time part of a Feed_Item's detail line (27.12). */
export type FeedWhen =
  | { readonly kind: 'pagesToday'; readonly pages: number; readonly ago: string }
  | { readonly kind: 'thisMorning' }
  | { readonly kind: 'ago'; readonly ago: string };

/**
 * "34 pages today · 2 h ago" for an item with today's pages; "This morning" for an item of the
 * morning of today; otherwise the Relative_Time ("Yesterday", "3 h ago").
 */
export function feedWhen(at: Instant, pagesToday: number | undefined, now: Instant): FeedWhen {
  const ago = relativeTime(at, now);
  if (pagesToday !== undefined) return { kind: 'pagesToday', pages: pagesToday, ago };
  const then = new Date(at);
  const today = new Date(now);
  const sameDay =
    then.getFullYear() === today.getFullYear() && then.getMonth() === today.getMonth() && then.getDate() === today.getDate();
  return sameDay && then.getHours() < 12 ? { kind: 'thisMorning' } : { kind: 'ago', ago };
}

/** The Relative_Time with its first letter in lower case, for an inbox time line after a detail (30.1). */
export function lowerFirst(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

// time left

/** Whole hours from `now` to the next local midnight, rounded down (29.1: 14 at the Demo_Date). */
export function hoursLeftToday(now: Instant): number {
  return Math.floor((nextLocalMidnight(now) - now) / HOUR);
}

/** The number of days in the month of `day`. */
export function daysInMonth(day: ISODate): number {
  const [y, m] = parts(day);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** The days in the month minus today's day of the month (29.3: 17 at the Demo_Date). */
export function daysLeftInMonth(today: ISODate): number {
  return daysInMonth(today) - parts(today)[2];
}

// the streak calendar (28.17)

export type CalendarDayState = 'lit' | 'frozen' | 'plain';

export interface CalendarCell {
  readonly day: number;
  readonly date: ISODate;
  readonly state: CalendarDayState;
  readonly today: boolean;
}

/** A run of consecutive read days (lit or frozen), as day numbers. */
export interface CalendarRun {
  readonly from: number;
  readonly to: number;
}

export interface MonthCalendar {
  readonly month: string;
  /** Empty cells before the 1st, with Monday first. */
  readonly lead: number;
  readonly cells: readonly CalendarCell[];
  /** Lit_Days of the month up to today. */
  readonly litCount: number;
  /** Frozen days of the month up to today. */
  readonly frozenCount: number;
  /** The runs of read days up to today, for the screen-reader label. */
  readonly runs: readonly CalendarRun[];
  readonly frozenDays: readonly number[];
  readonly todayDay: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function monthCalendar(today: ISODate, lit: readonly ISODate[], frozen: readonly ISODate[]): MonthCalendar {
  const [y, m, todayDay] = parts(today);
  const litSet = new Set(lit);
  const frozenSet = new Set(frozen);
  // getUTCDay: 0 is Sunday; Monday first puts Sunday last.
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: CalendarCell[] = [];
  const runs: CalendarRun[] = [];
  const frozenDays: number[] = [];
  let litCount = 0;
  let run: { from: number; to: number } | null = null;
  for (let day = 1; day <= daysInMonth(today); day++) {
    const date = `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(day)}`;
    const upToToday = day <= todayDay;
    const state: CalendarDayState = !upToToday
      ? 'plain'
      : litSet.has(date)
        ? 'lit'
        : frozenSet.has(date)
          ? 'frozen'
          : 'plain';
    cells.push({ day, date, state, today: day === todayDay });
    if (state === 'lit') litCount += 1;
    if (state === 'frozen') frozenDays.push(day);
    if (state !== 'plain') {
      if (run !== null && run.to === day - 1) run.to = day;
      else {
        run = { from: day, to: day };
        runs.push(run);
      }
    }
  }
  return {
    month: MONTH_NAMES[m - 1],
    lead,
    cells,
    litCount,
    frozenCount: frozenDays.length,
    runs: runs.map((r) => ({ from: r.from, to: r.to })),
    frozenDays,
    todayDay,
  };
}

/** The Streak seal thresholds (28.10). */
export const STREAK_SEAL_THRESHOLDS = [7, 30, 100, 365] as const;

/** The lowest Streak seal threshold above the longest streak, or null from 365 on (28.10). */
export function nextStreakSeal(longest: number): number | null {
  return STREAK_SEAL_THRESHOLDS.find((t) => t > longest) ?? null;
}

// the morning after (28.11, 28.13, 28.16)

/** What the Lapsed_Screen shows: for the Open_Missed_Day, or a preview of one. */
export interface LapsedView {
  /** False while no Open_Missed_Day exists: the screen previews the morning after (28.16). */
  readonly open: boolean;
  /** The run that ended before the Open_Missed_Day, or the current streak in the preview. */
  readonly days: number;
  /** `days` equals the longest streak: "Days, your longest yet". */
  readonly longestYet: boolean;
  readonly freezes: number;
  /** "Spend a freeze" is enabled: an Open_Missed_Day and at least one Freeze (28.12, 28.13). */
  readonly canSpend: boolean;
}

export function lapsedView(
  streak: Pick<StreakInfo, 'openMissedDay' | 'runBeforeOpen' | 'current' | 'longest' | 'freezes'>,
): LapsedView {
  const open = streak.openMissedDay !== null;
  const days = open ? streak.runBeforeOpen : streak.current;
  return { open, days, longestYet: days === streak.longest, freezes: streak.freezes, canSpend: open && streak.freezes >= 1 };
}
