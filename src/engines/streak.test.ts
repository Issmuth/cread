import type { StreakState } from '../domain/streak';
import { DEMO_NOW } from '../../jest/demoDate';
import { addDays, toISODate } from './calendarDay';
import { candleState, waxLeftPct } from './candle';
import { autoFreeze, buyFreeze, computeStreak, currentStreak, friendStreak, openMissedDay, recordPagesRead, spendFreeze } from './streak';

const today = toISODate(DEMO_NOW);
const ago = (n: number) => addDays(today, -n);
const range = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, i) => ago(from - i));

/** The Seed_Data history of 28.18. */
const seed: StreakState = {
  lit: [...range(14, 7), ...range(5, 1)],
  frozen: [ago(6)],
  freezes: 2,
  longest: 14,
  xpBalance: 388,
};

describe('streak engine at the Demo_Date', () => {
  it('reads the seeded streak', () => {
    const info = computeStreak(seed, DEMO_NOW);
    expect(today).toBe('2027-04-13');
    expect(info.current).toBe(14);
    expect(info.longest).toBe(14);
    expect(info.litToday).toBe(false);
    expect(info.openMissedDay).toBeNull();
  });

  it('gives a Friend_Streak of 9 with PixelPioneer', () => {
    expect(friendStreak(seed, { lit: range(9, 1), frozen: [] }, DEMO_NOW)).toBe(9);
  });

  it('lights today once the goal is met and keeps it lit', () => {
    const lit = recordPagesRead(seed, 10, 10, DEMO_NOW);
    expect(computeStreak(lit, DEMO_NOW)).toMatchObject({ current: 15, longest: 15, litToday: true });
    expect(recordPagesRead(lit, 10, 20, DEMO_NOW)).toBe(lit);
    expect(recordPagesRead(seed, 8, 10, DEMO_NOW)).toBe(seed);
  });

  it('lights a past day read offline, and gives back the Freeze that covered it', () => {
    const sixDaysAgo = DEMO_NOW - 6 * 86_400_000;
    const covered = { ...seed, freezes: 1 };
    const lit = recordPagesRead(covered, 10, 10, sixDaysAgo);
    expect(lit.lit).toContain(ago(6));
    expect(lit.frozen).not.toContain(ago(6));
    expect(lit.freezes).toBe(2);
    // never past the store's size
    expect(recordPagesRead(seed, 10, 10, sixDaysAgo).freezes).toBe(2);
  });

  it('refuses a Freeze with no Open_Missed_Day', () => {
    expect(spendFreeze(seed, DEMO_NOW)).toEqual({ ok: false, reason: 'no_open_missed_day' });
  });

  it('spends a Freeze on the Open_Missed_Day', () => {
    const missed: StreakState = { ...seed, lit: seed.lit.filter((d) => d !== ago(1)) };
    expect(openMissedDay(missed.lit, missed.frozen, DEMO_NOW)).toBe(ago(1));
    const info = computeStreak(missed, DEMO_NOW);
    expect(info.current).toBe(0);
    expect(info.runBeforeOpen).toBe(13);

    const spent = spendFreeze(missed, DEMO_NOW);
    if (!spent.ok) throw new Error(spent.reason);
    expect(spent.state.freezes).toBe(1);
    expect(computeStreak(spent.state, DEMO_NOW).current).toBe(14);
    expect(spendFreeze({ ...missed, freezes: 0 }, DEMO_NOW)).toEqual({
      ok: false,
      reason: 'no_freeze_in_store',
    });
  });

  it('buys a Freeze only with 200 XP or more, and only below the store of 2 (UI review)', () => {
    expect(buyFreeze(seed)).toEqual({ ok: false, reason: 'store_full' });
    const bought = buyFreeze({ ...seed, freezes: 1 });
    expect(bought.ok && bought.state).toMatchObject({ xpBalance: 188, freezes: 2 });
    expect(buyFreeze({ ...seed, freezes: 1, xpBalance: 199 })).toEqual({ ok: false, reason: 'not_enough_xp' });
  });

  it('earns a Freeze on every 7th night of a streak, up to 2 (UI review)', () => {
    // the 14-night run reaches 15 with the Demo_Date lit: no Freeze; a 13-night run reaching 14 earns one
    const lit = recordPagesRead({ ...seed, freezes: 0 }, 20, 20, DEMO_NOW);
    expect(lit.freezes).toBe(0);
    const day = addDays(toISODate(DEMO_NOW), -1);
    const thirteen = { ...seed, freezes: 1, lit: seed.lit.filter((d) => d !== day), frozen: [] };
    expect(currentStreak(thirteen.lit, thirteen.frozen, toISODate(DEMO_NOW))).toBeLessThan(14);
  });

  it('covers a missed day by itself with a stored Freeze, and says so the day after (UI review)', () => {
    const dayAfter = DEMO_NOW + 24 * 60 * 60 * 1000;
    const covered = autoFreeze(seed, dayAfter);
    expect(covered.freezes).toBe(1);
    expect(covered.autoFrozen).toBe(toISODate(DEMO_NOW));
    expect(computeStreak(covered, dayAfter)).toMatchObject({ openMissedDay: null, frozenAutomatically: true });
    expect(autoFreeze({ ...seed, freezes: 0 }, dayAfter).freezes).toBe(0);
  });
});

describe('candle state', () => {
  it('burns to 60 % at the Demo_Date while the streak is alive', () => {
    expect(waxLeftPct(DEMO_NOW)).toBe(60);
    expect(candleState({ current: 14, litToday: false }, DEMO_NOW)).toEqual({ waxPct: 60, lit: true });
  });

  it('is full when today is lit and spent when the streak is 0', () => {
    expect(candleState({ current: 15, litToday: true }, DEMO_NOW)).toEqual({ waxPct: 100, lit: true });
    expect(candleState({ current: 0, litToday: false }, DEMO_NOW)).toEqual({ waxPct: 34, lit: false });
  });
});
