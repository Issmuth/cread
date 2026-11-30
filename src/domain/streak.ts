import type { ISODate } from './time';

/** The stored streak history (Requirement 28). */
export interface StreakState {
  /** Lit_Days: local days on which the daily goal was met. */
  lit: ISODate[];
  /** Days covered by a spent Freeze. */
  frozen: ISODate[];
  /** Freezes in store. */
  freezes: number;
  /** Highest current streak ever reached (28.5). */
  longest: number;
  /** XP the User can spend: the one XP currency, so spending it also costs weekly league XP (UI review). */
  xpBalance: number;
  /** The last missed day a stored Freeze covered by itself (UI review). */
  autoFrozen?: ISODate;
}

/** One reader's days for the Friend_Streak: Lit_Days and frozen days. */
export interface StreakDays {
  lit: readonly ISODate[];
  frozen: readonly ISODate[];
}

/** The streak as screens read it, derived from a StreakState and the Mock_Clock. */
export interface StreakInfo {
  today: ISODate;
  /** Current streak (28.2). */
  current: number;
  longest: number;
  freezes: number;
  xpBalance: number;
  /** Today is a Lit_Day. */
  litToday: boolean;
  /** Yesterday while it is the Open_Missed_Day (28.3), otherwise null. */
  openMissedDay: ISODate | null;
  /**
   * Length of the run that ended on the day before the Open_Missed_Day
   * (the "s" of 28.6 and 28.11), or 0 when there is no Open_Missed_Day.
   */
  runBeforeOpen: number;
  lit: readonly ISODate[];
  frozen: readonly ISODate[];
  /** A stored Freeze covered yesterday by itself: "A freeze kept your {s} nights" (UI review). */
  frozenAutomatically: boolean;
}

/** What the Candle draws: wax height as a whole percent of the column, and the flame. */
export interface CandleState {
  waxPct: number;
  lit: boolean;
}

/** The result of "Buy for 200 XP" (28.7). */
export interface FreezePurchase {
  freezes: number;
  xpBalance: number;
}
