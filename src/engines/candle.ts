/**
 * Candle state (Requirement 12): wax height and flame on the Streak_Screen and the
 * Chapter_Done_Screen. Pure: the Mock_Clock's time comes in as `now`.
 */
import type { CandleState, StreakInfo } from '../domain/streak';
import type { Instant } from '../domain/time';
import { nextLocalMidnight, startOfLocalDay } from './calendarDay';

/** Wax height of an unlit Candle, as on the Lapsed_Screen (12.4, 12.9). */
export const SPENT_WAX_PCT = 34;

/** The Lapsed_Screen's Candle, whatever the pages read and the time (12.4). */
export const LAPSED_CANDLE: CandleState = { waxPct: SPENT_WAX_PCT, lit: false };

/**
 * Share of today left until the next local midnight, as a whole percent (12.2).
 * The day's length comes from its two midnights, so 23 h and 25 h days are handled.
 */
export function waxLeftPct(now: Instant): number {
  const start = startOfLocalDay(now);
  const end = nextLocalMidnight(now);
  return Math.round(((end - now) / (end - start)) * 100);
}

/**
 * - Today is a Lit_Day: full wax, lit (12.3).
 * - Streak above 0, today not lit: wax burns down with the day, lit (12.2).
 * - Streak 0, today not lit: 34 % wax, wick only (12.9).
 */
export function candleState(
  streak: Pick<StreakInfo, 'current' | 'litToday'>,
  now: Instant
): CandleState {
  if (streak.litToday) return { waxPct: 100, lit: true };
  if (streak.current > 0) return { waxPct: waxLeftPct(now), lit: true };
  return { ...LAPSED_CANDLE };
}
