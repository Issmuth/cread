import type { League, LeagueStanding } from '@/domain';

/** The weekly league (Requirements 27.1, 47.5, 49.4 to 49.7). */
export interface LeagueRepo {
  /** The User's league, rank and league size this week. */
  getStanding(): Promise<LeagueStanding>;
  /** Every reader of the User's league ranked by weekly XP. */
  getLeague(): Promise<League>;
  /** Puts away the results card of the week that just closed (UI review). */
  dismissWeekResult(): Promise<void>;
}
