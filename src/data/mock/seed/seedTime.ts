/**
 * Seed times (77.4). Every Seed_Data time is written relative to the Mock_Clock, so the pinned
 * clock shows the Prototype's values and the live clock keeps the same relative ages.
 *
 * Two kinds of offset are used:
 * - ages and lead times ("10 min ago", "ends Sunday") as offsets from `now` or `today`;
 * - dates the Prototype prints ("Borrowed 30 Mar 2027", "Member since January 2026") as the literal
 *   date, shifted by the distance between today and the Demo_Date (13 April 2027), so the pinned
 *   clock gives the literal date back.
 */
import type { MockClock } from '@/data/mock/clock';
import type { Weekday } from '@/domain/common';
import type { Instant, ISODate } from '@/domain/time';
import { addDays, daysBetween, startOfLocalDay, toISODate } from '@/engines/calendarDay';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** The Demo_Date's local calendar date. */
export const DEMO_TODAY: ISODate = '2027-04-13';

export interface SeedTime {
  readonly now: Instant;
  readonly today: ISODate;
  /** `now` minus `n` minutes. */
  minutesAgo(n: number): Instant;
  /** `now` minus `n` hours. */
  hoursAgo(n: number): Instant;
  /** The calendar date `n` days before today. */
  daysAgo(n: number): ISODate;
  /** The calendar date `n` days after today. */
  daysAhead(n: number): ISODate;
  /** An instant on a local date at a local clock time 'HH:MM'. */
  at(day: ISODate, time: string): Instant;
  /** The first date after today that falls on `weekday` (one to seven days ahead). */
  next(weekday: Weekday): ISODate;
  /** A date the Prototype prints, shifted by today's distance from the Demo_Date. */
  shift(literal: ISODate): ISODate;
  /** The 1st of a month the Prototype prints ('YYYY-MM'), shifted by today's months from April 2027. */
  shiftMonth(literal: string): ISODate;
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

export function seedTime(clock: MockClock): SeedTime {
  const now = clock.now();
  const today = toISODate(now);
  const offset = daysBetween(DEMO_TODAY, today);
  const [ty, tm] = today.split('-').map(Number);
  const monthOffset = (ty - 2027) * 12 + (tm - 4);
  const at = (day: ISODate, time: string): Instant => {
    const [y, m, d] = day.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  };
  return {
    now,
    today,
    minutesAgo: (n) => now - n * MINUTE,
    hoursAgo: (n) => now - n * HOUR,
    daysAgo: (n) => addDays(today, -n),
    daysAhead: (n) => addDays(today, n),
    at,
    next: (weekday) => {
      const day = new Date(startOfLocalDay(now)).getDay();
      const ahead = ((weekday - day + 7) % 7) || 7;
      return addDays(today, ahead);
    },
    shift: (literal) => addDays(literal, offset),
    shiftMonth: (literal) => {
      const [y, m] = literal.split('-').map(Number);
      const index = y * 12 + (m - 1) + monthOffset;
      return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}-01`;
    },
  };
}
