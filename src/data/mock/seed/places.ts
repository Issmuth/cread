/**
 * Seed_Data: meeting places.
 *
 * Source: design/app.js lines 864-866: `VENUES` (the Public_Places a search finds), `CLUBPLACES`
 * (Night Shift meets at the Corner Café, Station Road, on Sundays at 16:00) and `myPlaces` (the
 * User's saved place, "saved 12 March").
 */
import type { ClubPlace, PublicPlace, SavedPlace } from '@/domain';
import type { PlacesRecord } from '../graph';
import { CLUB_NIGHT_SHIFT } from './ids';
import type { SeedTime } from './seedTime';

/** design/app.js line 864. */
export const VENUES: readonly PublicPlace[] = [
  { name: 'Central Library', street: 'Mill Road', type: 'library' },
  { name: 'Corner Café', street: 'Station Road', type: 'café' },
  { name: 'The Reading Room', street: 'High Street', type: 'café' },
  { name: "Hartley's Books", street: 'Market Square', type: 'bookshop' },
  { name: 'Museum café', street: 'Park Lane', type: 'café' },
  { name: 'Riverside Library', street: 'Quay Street', type: 'library' },
];

export const CORNER_CAFE: PublicPlace = VENUES[1];

/** design/app.js line 865. */
export const CLUB_PLACES: readonly ClubPlace[] = [
  { clubId: CLUB_NIGHT_SHIFT, clubName: 'Night Shift', place: { ...CORNER_CAFE }, day: 0, time: '16:00' },
];

/**
 * design/app.js line 866. The Prototype gives the place's name and street; it is the steps of the
 * Central Library, so its type is a library.
 */
export function seedSavedPlaces(time: SeedTime): SavedPlace[] {
  return [
    {
      place: { name: 'The library steps', street: 'Central Library, Mill Road', type: 'library' },
      savedOn: time.shift('2027-03-12'),
    },
  ];
}

export function seedPlaces(time: SeedTime): PlacesRecord {
  return {
    venues: VENUES.map((v) => ({ ...v })),
    clubPlaces: CLUB_PLACES.map((c) => ({ ...c, place: { ...c.place } })),
    saved: seedSavedPlaces(time),
  };
}
