/**
 * The 52 screens of the Prototype and where the Navigator places them (16.1, 16.2, 16.5, 16.6).
 *
 * Pure: no React or React Native import. Each id is the screen's `<section class="shot" id>` in
 * `design/index.html` (and its `#id` in `design/flows.md`), and each screen has exactly one route,
 * `/<id>`, in `src/app/`:
 * - `onboarding`: `src/app/(onboarding)/<id>.tsx`, screens 01 to 09, no Tab_Bar (16.2);
 * - a tab: `src/app/(tabs)/(<tab>)/<id>.tsx`, the 19 screens that show the Tab_Bar with that tab
 *   marked current, whichever screen the User came from (16.5);
 * - `full`: `src/app/(full)/<id>.tsx`, the other full-screen screens, no Tab_Bar (16.6).
 */
import type { TabId } from '@/components/frame/TabBar';

/** Where a screen's route lives: the onboarding group, one of the four tab stacks, or full screen. */
export type ScreenPlace = 'onboarding' | 'full' | TabId;

export interface ScreenSpec {
  /** The two-digit number of the Prototype's `.shot-head .num`. */
  readonly number: number;
  readonly place: ScreenPlace;
}

/** Every screen in the Prototype's order (`.shot-head .num` 01 to 52). */
export const SCREENS = {
  // Getting started (g-start)
  welcome: { number: 1, place: 'onboarding' },
  signup: { number: 2, place: 'onboarding' },
  login: { number: 3, place: 'onboarding' },
  card: { number: 4, place: 'onboarding' },
  goal: { number: 5, place: 'onboarding' },
  comfort: { number: 6, place: 'onboarding' },
  room: { number: 7, place: 'onboarding' },
  reminder: { number: 8, place: 'onboarding' },
  firstbook: { number: 9, place: 'onboarding' },
  // Today (g-today)
  today: { number: 10, place: 'today' },
  streak: { number: 11, place: 'full' },
  lapsed: { number: 12, place: 'full' },
  quests: { number: 13, place: 'full' },
  inbox: { number: 14, place: 'full' },
  // Library (g-library)
  library: { number: 15, place: 'library' },
  shelf: { number: 16, place: 'library' },
  drawer: { number: 17, place: 'library' },
  book: { number: 18, place: 'library' },
  // Reading (g-reading)
  reader: { number: 19, place: 'full' },
  menu: { number: 20, place: 'full' },
  booksearch: { number: 21, place: 'full' },
  contents: { number: 22, place: 'full' },
  aids: { number: 23, place: 'full' },
  checkpoint: { number: 24, place: 'full' },
  write: { number: 25, place: 'full' },
  done: { number: 26, place: 'full' },
  finished: { number: 27, place: 'full' },
  words: { number: 28, place: 'full' },
  // Races (g-races)
  race: { number: 29, place: 'races' },
  newrace: { number: 30, place: 'full' },
  raceend: { number: 31, place: 'races' },
  league: { number: 32, place: 'races' },
  // Club (g-club)
  club: { number: 33, place: 'club' },
  note: { number: 34, place: 'club' },
  members: { number: 35, place: 'club' },
  find: { number: 36, place: 'club' },
  newclub: { number: 37, place: 'club' },
  readalong: { number: 38, place: 'club' },
  friend: { number: 39, place: 'club' },
  // Exchange (g-exchange)
  exchange: { number: 40, place: 'library' },
  addpaper: { number: 41, place: 'full' },
  addown: { number: 42, place: 'full' },
  theirshelf: { number: 43, place: 'library' },
  swapoffer: { number: 44, place: 'library' },
  swapdone: { number: 45, place: 'library' },
  swapchat: { number: 46, place: 'full' },
  // You (g-you)
  // the reader's own tab, Your card (UI review, 30 Nov)
  profile: { number: 47, place: 'reader' },
  friends: { number: 48, place: 'full' },
  seals: { number: 49, place: 'full' },
  settings: { number: 50, place: 'full' },
  places: { number: 51, place: 'full' },
  account: { number: 52, place: 'full' },
} as const satisfies Readonly<Record<string, ScreenSpec>>;

export type ScreenId = keyof typeof SCREENS;

/** The screen ids in the Prototype's order. */
export const SCREEN_IDS = Object.keys(SCREENS) as readonly ScreenId[];

/** The route path of a screen. Route groups add no path segment, so every screen is `/<id>`. */
export type ScreenPath = `/${ScreenId}`;

export function screenPath(id: ScreenId): ScreenPath {
  return `/${id}`;
}

/** The screens that show the Tab_Bar with `tab` marked current. */
export type TabScreenId<T extends TabId = TabId> = {
  [K in ScreenId]: (typeof SCREENS)[K]['place'] extends T ? K : never;
}[ScreenId];

/** The tab marked current on a screen, or `null` on the 33 screens without the Tab_Bar (16.5, 16.6). */
export function tabOf(id: ScreenId): TabId | null {
  const place: ScreenPlace = SCREENS[id].place;
  return place === 'onboarding' || place === 'full' ? null : place;
}

/** Each tab's root screen, which a press on that tab opens (16.7). */
export const TAB_ROOT = {
  today: 'today',
  library: 'library',
  races: 'race',
  club: 'club',
  reader: 'profile',
} as const satisfies { readonly [T in TabId]: TabScreenId<T> };
