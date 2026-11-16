import type { FreezePurchase, ReaderId, StreakInfo } from '@/domain';

/** Streaks and freezes (Requirement 28). */
export interface StreakRepo {
  getStreak(): Promise<StreakInfo>;
  /**
   * Spends one Freeze on the Open_Missed_Day (28.6). Rejects `invalid_input` when no Open_Missed_Day exists
   * (28.4) and `limit_reached` when the store holds no Freeze.
   */
  spendFreeze(): Promise<StreakInfo>;
  /** "Buy for 200 XP" (28.7). Rejects `limit_reached` while the XP_Balance is below 200. */
  buyFreeze(): Promise<FreezePurchase>;
  /** The Friend_Streak in days with another reader (28.10). */
  friendStreak(readerId: ReaderId): Promise<number>;
}
