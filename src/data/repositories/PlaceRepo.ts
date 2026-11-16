import type { ClubPlace, PublicPlace, SavedPlace } from '@/domain';

/** Public places for meet-ups (Requirements 60.10 to 60.13, 64). */
export interface PlaceRepo {
  /** Public_Places matching the query; empty when none matches (60.12). */
  search(query: string): Promise<PublicPlace[]>;
  /** The User's saved places (64.1). */
  saved(): Promise<SavedPlace[]>;
  /** Saves a place "saved today", once per place name (64.3, 60.14). */
  save(place: PublicPlace): Promise<SavedPlace>;
  /** "Remove" (64.4). Rejects `not_found` for a place not saved. */
  remove(name: string): Promise<void>;
  /** The meeting places of the User's clubs (64.1). */
  clubPlaces(): Promise<ClubPlace[]>;
}
