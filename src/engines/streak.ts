/**
 * Streak_Engine (Requirement 28): Lit_Days, Freezes, the current, longest and friend streaks.
 * Pure: every function takes the Mock_Clock's time as an argument.
 */
import type { StreakDays, StreakInfo, StreakState } from '../domain/streak';
import type { Instant, ISODate } from '../domain/time';
import { addDays, toISODate } from './calendarDay';

/** XP price of one Freeze (28.7). */
export const FREEZE_COST_XP = 200;
/** The most Freezes the store holds, earned or bought (UI review). */
export const MAX_FREEZES = 2;
/** Every this many nights of streak earns a Freeze (UI review). */
export const FREEZE_EARNED_EVERY = 7;

export type FreezeRefusal = 'no_open_missed_day' | 'no_freeze_in_store';
export type BuyRefusal = 'not_enough_xp' | 'store_full';

export type StreakResult<R> = { ok: true; state: StreakState } | { ok: false; reason: R };

type DaySet = ReadonlySet<ISODate>;

function covered(lit: DaySet, frozen: DaySet, day: ISODate): boolean {
  return lit.has(day) || frozen.has(day);
}

/** Length of the run of consecutive Lit_Days or frozen days ending on `day` (0 if `day` is a Missed_Day). */
function runEndingOn(lit: DaySet, frozen: DaySet, day: ISODate): number {
  let n = 0;
  let d = day;
  while (covered(lit, frozen, d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

function withDay(days: readonly ISODate[], day: ISODate): ISODate[] {
  return days.includes(day) ? [...days] : [...days, day].sort();
}

/**
 * Current streak (28.2): the run of Lit_Days or frozen days ending today when today
 * is a Lit_Day and ending yesterday otherwise; 0 when that last day is a Missed_Day.
 */
export function currentStreak(
  lit: readonly ISODate[],
  frozen: readonly ISODate[],
  today: ISODate
): number {
  const litSet = new Set(lit);
  const end = litSet.has(today) ? today : addDays(today, -1);
  return runEndingOn(litSet, new Set(frozen), end);
}

/**
 * The Open_Missed_Day (28.3): yesterday, while it is neither a Lit_Day nor frozen and
 * the day before it is. Because "yesterday" is taken from `now`, the window closes by
 * itself at the local midnight that ends today.
 */
export function openMissedDay(
  lit: readonly ISODate[],
  frozen: readonly ISODate[],
  now: Instant
): ISODate | null {
  const litSet = new Set(lit);
  const frozenSet = new Set(frozen);
  const yesterday = addDays(toISODate(now), -1);
  if (covered(litSet, frozenSet, yesterday)) return null;
  return covered(litSet, frozenSet, addDays(yesterday, -1)) ? yesterday : null;
}

/** Raises `longest` to the current streak if it is higher; never lowers it (28.5). */
export function trackLongest(state: StreakState, now: Instant): StreakState {
  const current = currentStreak(state.lit, state.frozen, toISODate(now));
  return current > state.longest ? { ...state, longest: current } : state;
}

/**
 * Marks today a Lit_Day once today's pages read reach the daily goal (28.1). `now` may be a past
 * moment, for pages read offline and synced later: that day is lit, and a Freeze that covered it
 * goes back to the store.
 * A Lit_Day is never taken back, so a goal raised later the same day changes nothing.
 */
export function recordPagesRead(
  state: StreakState,
  pagesToday: number,
  dailyGoal: number,
  now: Instant
): StreakState {
  const today = toISODate(now);
  if (pagesToday < dailyGoal || state.lit.includes(today)) return state;
  // a day read offline and synced later may have been covered by a Freeze meanwhile: it comes back
  const wasFrozen = state.frozen.includes(today);
  const unfrozen = wasFrozen
    ? { ...state, frozen: state.frozen.filter((d) => d !== today), freezes: Math.min(MAX_FREEZES, state.freezes + 1) }
    : state;
  const lit = trackLongest({ ...unfrozen, lit: withDay(state.lit, today) }, now);
  // every 7th night of a streak earns a Freeze, while the store has room (UI review)
  const run = currentStreak(lit.lit, lit.frozen, today);
  const earned = run > 0 && run % FREEZE_EARNED_EVERY === 0 && lit.freezes < MAX_FREEZES;
  return earned ? { ...lit, freezes: lit.freezes + 1 } : lit;
}

/**
 * A missed day with a Freeze in store is covered by itself (UI review): the Missed_Day screen only
 * appears when none was left. Returns the state unchanged when there is nothing to cover.
 */
export function autoFreeze(state: StreakState, now: Instant): StreakState {
  const day = openMissedDay(state.lit, state.frozen, now);
  if (day === null || state.freezes < 1) return state;
  const spent = spendFreeze(state, now);
  return spent.ok ? { ...spent.state, autoFrozen: day } : state;
}

/**
 * Spends one Freeze on the Open_Missed_Day (28.4, 28.6). Refused, with the state
 * unchanged, when there is no Open_Missed_Day or no Freeze in store.
 */
export function spendFreeze(state: StreakState, now: Instant): StreakResult<FreezeRefusal> {
  const day = openMissedDay(state.lit, state.frozen, now);
  if (day === null) return { ok: false, reason: 'no_open_missed_day' };
  if (state.freezes < 1) return { ok: false, reason: 'no_freeze_in_store' };
  const next: StreakState = {
    ...state,
    freezes: state.freezes - 1,
    frozen: withDay(state.frozen, day),
  };
  return { ok: true, state: trackLongest(next, now) };
}

/** Whether "Buy for 200 XP" is enabled (28.8). */
export function canBuyFreeze(xpBalance: number, freezes = 0): boolean {
  return xpBalance >= FREEZE_COST_XP && freezes < MAX_FREEZES;
}

/**
 * Buys one Freeze for 200 XP (28.7). No upper limit on Freezes in store; the weekly
 * league XP is not part of this state and is left alone. Refused below 200 XP.
 */
export function buyFreeze(state: StreakState): StreakResult<BuyRefusal> {
  if (state.freezes >= MAX_FREEZES) return { ok: false, reason: 'store_full' };
  if (!canBuyFreeze(state.xpBalance, state.freezes)) return { ok: false, reason: 'not_enough_xp' };
  return {
    ok: true,
    state: { ...state, xpBalance: state.xpBalance - FREEZE_COST_XP, freezes: state.freezes + 1 },
  };
}

/** Everything the streak screens read, derived from the stored state at `now`. */
export function computeStreak(state: StreakState, now: Instant): StreakInfo {
  const today = toISODate(now);
  const litSet = new Set(state.lit);
  const frozenSet = new Set(state.frozen);
  const current = currentStreak(state.lit, state.frozen, today);
  const open = openMissedDay(state.lit, state.frozen, now);
  return {
    today,
    current,
    longest: Math.max(state.longest, current),
    freezes: state.freezes,
    xpBalance: state.xpBalance,
    litToday: litSet.has(today),
    openMissedDay: open,
    runBeforeOpen: open === null ? 0 : runEndingOn(litSet, frozenSet, addDays(open, -1)),
    lit: state.lit,
    frozen: state.frozen,
    frozenAutomatically: state.autoFrozen !== undefined && state.autoFrozen === addDays(today, -1),
  };
}

/**
 * Friend_Streak: consecutive days, ending today when both readers have a Lit_Day today
 * and yesterday otherwise, on which each reader had a Lit_Day or a frozen day.
 */
export function friendStreak(user: StreakDays, friend: StreakDays, now: Instant): number {
  const today = toISODate(now);
  const uLit = new Set(user.lit);
  const uFrozen = new Set(user.frozen);
  const fLit = new Set(friend.lit);
  const fFrozen = new Set(friend.frozen);
  let d = uLit.has(today) && fLit.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (covered(uLit, uFrozen, d) && covered(fLit, fFrozen, d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}
