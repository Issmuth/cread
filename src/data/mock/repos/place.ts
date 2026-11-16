/**
 * PlaceRepo on the Mock_Backend (Requirements 60.10 to 60.14, 64).
 *
 * A place search knows only the seeded Public_Places (`VENUES` stands in for a places service,
 * design/app.js lines 863-872): it matches the query, trimmed and ignoring case, against the
 * place's name, street and type joined by spaces, and an empty query lists every place (60.12).
 * Saving keeps a place once per place name (`savePlace`, design/app.js line 895).
 */
import type { ClubPlace, PublicPlace, SavedPlace } from '@/domain';
import type { PlaceRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
import type { MockGraph } from '../graph';
const PLACE_TYPES: readonly PublicPlace['type'][] = ['café', 'library', 'bookshop', 'museum'];
const copyPlace = (p: PublicPlace): PublicPlace => ({ name: p.name, street: p.street, type: p.type });
export function searchPlaces(g: MockGraph, query: string): PublicPlace[] {
  const s = query.trim().toLowerCase();
  return g.places.venues
    .filter((v) => !s || [v.name, v.street, v.type].join(' ').toLowerCase().includes(s))
    .map(copyPlace);
}
/** Saves the place "saved today" unless a place of that name is saved. Call inside `mutate`. */
export function savePlaceIn(g: MockGraph, place: PublicPlace, today: string): SavedPlace {
  const saved = g.places.saved.find((p) => p.place.name === place.name);
  if (saved) return saved;
  const added: SavedPlace = { place: copyPlace(place), savedOn: today };
  g.places.saved.push(added);
  return added;
}
export function checkPublicPlace(place: PublicPlace): void {
  if (place.name.trim().length === 0 || !PLACE_TYPES.includes(place.type)) {
    fail('invalid_input', 'Only a named public place can be saved');
  }
}
/** The meeting places of the User's clubs (64.1). */
export function myClubPlaces(g: MockGraph): ClubPlace[] {
  return g.places.clubPlaces.filter((c) => g.clubs.mine.includes(c.clubId));
}
export function createPlaceRepo(ctx: MockContext): PlaceRepo {
  return {
    async search(query: string): Promise<PublicPlace[]> {
      return searchPlaces(ctx.store.get(), query);
    },
    async saved(): Promise<SavedPlace[]> {
      return ctx.store.get().places.saved;
    },
    async save(place: PublicPlace): Promise<SavedPlace> {
      checkPublicPlace(place);
      const today = ctx.clock.today();
      return mutate(ctx, (g) => savePlaceIn(g, place, today));
    },
    async remove(name: string): Promise<void> {
      await mutate(ctx, (g) => {
        const before = g.places.saved.length;
        g.places.saved = g.places.saved.filter((p) => p.place.name !== name);
        if (g.places.saved.length === before) fail('not_found', `Place "${name}" is not saved`);
      });
    },
    async clubPlaces(): Promise<ClubPlace[]> {
      return myClubPlaces(ctx.store.get());
    },
  };
}
