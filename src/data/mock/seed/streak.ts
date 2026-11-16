/**
 * Seed_Data: the User's streak history and the Other_Readers' reading days.
 *
 * Sources: Requirement 28.18 (the history behind design/index.html lines 324-356, #streak: "14
 * days", the April calendar, "2 freezes in store", "9 days with PixelPioneer"), the XP_Balance of
 * 388 (#race league row, line 887), and Irisftw's "reached a 30-day streak" this morning
 * (#today feed, line 292).
 */
import type { ReaderId, StreakDays, StreakState } from '@/domain';
import { R } from './readers';
import type { SeedTime } from './seedTime';

/** Days `from` to `to` days ago (inclusive), oldest first. */
function agoRange(time: SeedTime, from: number, to: number) {
  return Array.from({ length: from - to + 1 }, (_, i) => time.daysAgo(from - i));
}

/**
 * Lit_Days 14 to 7 and 5 to 1 days ago, a frozen day 6 days ago and a Missed_Day 15 days ago
 * (28.18): a current streak of 14 at the Demo_Date, with 1 to 6 and 8 to 12 April lit and 7 April frozen.
 */
export function seedStreak(time: SeedTime): StreakState {
  return {
    lit: [...agoRange(time, 14, 7), ...agoRange(time, 5, 1)],
    frozen: [time.daysAgo(6)],
    freezes: 2,
    longest: 14,
    xpBalance: 388,
  };
}

export function seedReaderDays(time: SeedTime): Record<ReaderId, StreakDays> {
  return {
    // Lit on each of the 9 days before today and not on the 10th: a Friend_Streak of 9 (28.18).
    [R.pixel]: { lit: agoRange(time, 9, 1), frozen: [] },
    // A 30-day streak reached this morning: lit today and the 29 days before.
    [R.iris]: { lit: agoRange(time, 29, 0), frozen: [] },
  };
}
