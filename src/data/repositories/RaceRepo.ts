import type { NewRace, Race, RaceId, RaceResult } from '@/domain';

/** Races (Requirements 30.3, 41.8, 47 to 49). */
export interface RaceRepo {
  /** The User's races: waiting, running and finished (47.1, 47.2, 47.4). */
  list(): Promise<Race[]>;
  /** Rejects `not_found` for an unknown race. */
  get(id: RaceId): Promise<Race>;
  /** The send button of the New_Race_Screen (48.7). Rejects `invalid_input` when no reader is chosen. */
  create(race: NewRace): Promise<Race>;
  /** "Join" on a race invite (30.3). */
  join(id: RaceId): Promise<Race>;
  /** "Decline" on a race invite: the User is no longer invited (UI review). */
  decline(id: RaceId): Promise<void>;
  /** The Race_End_Screen (49.1). Rejects `not_found` while the race has not finished. */
  result(id: RaceId): Promise<RaceResult>;
}
