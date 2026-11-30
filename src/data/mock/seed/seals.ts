/**
 * Seed_Data: the 24 Wax_Seals with the User's progress, and the seal ids other tables use.
 *
 * Sources: design/index.html lines 1529-1556 (#seals: families, emblems, wax, "{a}/{z}" in
 * `data-n`, pressed or `.seal.off`), lines 1481-1482 (#profile: the four pressed seals) and
 * design/app.js lines 733-739 (`FRIENDS[*].seals`, including Irisftw's "Gothic II").
 *
 * A seal's name and rule text are Copy_Table entries keyed by its id. An unpressed seal shows as
 * `.seal.off`; its `tone` is the wax it presses in (First exchange presses in moss, 59.11). The
 * Prototype pressed nearly every seal in red; the waxes are spread so the case reads as a collection
 * (UI review, screen 49), each chosen for its seal (silver frost for Russian novels, ebony for 100 days).
 */
import type { IconRef, Seal, SealBadge, SealFamily, SealTone } from '@/domain';

export const SEAL = {
  days7: 'streak-7-days',
  days30: 'streak-30-days',
  days100: 'streak-100-days',
  year: 'streak-a-year',
  books5: 'books-5',
  gothic1: 'books-gothic-1',
  gothic2: 'books-gothic-2',
  books10: 'books-10',
  books25: 'books-25',
  russian1: 'books-russian-novels-1',
  shortReads1: 'books-short-reads-1',
  firstRace: 'races-first-race',
  racesWon3: 'races-3-won',
  ghostRacer: 'races-ghost-racer',
  photoFinish: 'races-photo-finish',
  giltLeague: 'races-gilt-league',
  clubFounder: 'club-founder',
  firstNote: 'club-first-note',
  kindReader: 'club-kind-reader',
  byTheCalendar: 'club-by-the-calendar',
  words50: 'words-50',
  cleanRun: 'words-clean-run',
  questionSetter: 'words-question-setter',
  firstExchange: 'exchange-first',
  wellTravelled: 'exchange-well-travelled',
} as const;

const seal = (
  family: SealFamily,
  id: string,
  emblem: IconRef,
  tone: SealTone,
  progress: number,
  target: number,
  pressed: boolean
): Seal => ({ id, family, emblem, tone, progress, target, pressed });

/** design/index.html lines 1531-1555, in screen order. */
export function seedSeals(): Seal[] {
  return [
    seal('streak', SEAL.days7, 'fire-simple', 'red', 7, 7, true),
    seal('streak', SEAL.days30, 'trophy', 'gold', 14, 30, false),
    seal('streak', SEAL.days100, 'castle-turret', 'ebony', 14, 100, false),
    seal('streak', SEAL.year, 'calendar-blank', 'silver', 14, 365, false),
    seal('books', SEAL.books5, 'book-open', 'navy', 5, 5, true),
    seal('books', SEAL.gothic1, 'skull', 'moss', 3, 3, true),
    seal('books', SEAL.books10, 'books', 'plum', 5, 10, false),
    seal('books', SEAL.books25, 'ranking', 'gold', 5, 25, false),
    seal('books', SEAL.russian1, 'snowflake', 'silver', 0, 3, false),
    seal('books', SEAL.shortReads1, 'note-pencil', 'teal', 4, 10, false),
    seal('races', SEAL.firstRace, 'sword', 'gold', 1, 1, true),
    seal('races', SEAL.racesWon3, 'flag-checkered', 'red', 1, 3, false),
    seal('races', SEAL.ghostRacer, 'ghost', 'ivory', 0, 1, false),
    seal('races', SEAL.photoFinish, 'eye', 'navy', 0, 1, false),
    // Top ten: a week finished in the leaderboard's top ten (UI review: one league, no tiers)
    seal('races', SEAL.giltLeague, 'crown-simple', 'gold', 0, 1, false),
    seal('club', SEAL.clubFounder, 'users-three', 'plum', 0, 1, false),
    seal('club', SEAL.firstNote, 'chat-teardrop-text', 'teal', 0, 1, false),
    seal('club', SEAL.kindReader, 'hands-clapping', 'red', 31, 50, false),
    seal('club', SEAL.byTheCalendar, 'bell', 'navy', 0, 1, false),
    seal('words', SEAL.words50, 'bookmark-simple', 'moss', 4, 50, false),
    seal('words', SEAL.cleanRun, 'check', 'ivory', 6, 10, false),
    seal('words', SEAL.questionSetter, 'puzzle-piece', 'plum', 2, 10, false),
    seal('exchange', SEAL.firstExchange, 'arrows-down-up', 'moss', 0, 1, false),
    seal('exchange', SEAL.wellTravelled, 'share-network', 'teal', 0, 5, false),
  ];
}

/** A pressed badge as another reader's card shows it (`FRIENDS[*].seals`: wax, emblem, label). */
export const badge = (id: string, emblem: IconRef, tone: SealTone): SealBadge => ({ id, emblem, tone, pressed: true });
