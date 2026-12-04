/**
 * The Guide's tours: a few tips per screen, shown the first time the reader opens that screen and
 * pointing only at what the screen does not already say in words (user, 4 Dec). Folio, a book by day
 * and the ghost of one after dark, flies to each target in turn.
 *
 * Pure: no React or React Native import.
 *
 * A step points at a `GuideTarget` the screen's frame holds (`target`, the id inside that frame), or
 * at nothing (the greeting). A step whose target is not on the screen yet (no race running, no
 * checkpoint ahead) waits: it is not marked seen and shows the first time its target is there, so a
 * screen's tips arrive with the things they are about.
 */
import type { CopyKey, CopyPlaceholders } from '@/copy';

type GuideKey = Extract<CopyKey, `guide.${string}`>;
/** A Guide line with no placeholders: each tip is said as written. */
export type GuideLine = { [K in GuideKey]: [CopyPlaceholders<K>] extends [never] ? K : never }[GuideKey];

/** The screens with a tour: the Prototype screen id of each frame that names one. */
export type TourId = 'today' | 'reader' | 'library' | 'race' | 'club' | 'exchange';

/** A part of the target's box, as shares of its width and height (the Reader_Screen's tap zones). */
export interface TargetPart {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

/**
 * The state a screen is put in for a tip: the Reader_Screen zoomed out to its menu, or (by default) its
 * page. A screen with stages registers how to reach them (`registerStage`); the tour puts it back on its
 * page when it ends.
 */
export type GuideStage = 'page' | 'menu';

export interface TourStep {
  /** Kept in the `guide` store once shown. */
  readonly id: string;
  /** The `GuideTarget` id inside the screen's frame, or `null` for a step that points at nothing. */
  readonly target: string | null;
  /** Only these parts of the target are lit, each its own hole (the Reader_Screen's tap zones). */
  readonly parts?: readonly TargetPart[];
  /** A label inside each part's hole ("Back", "Next page"), in the same order. */
  readonly marks?: readonly GuideLine[];
  /** The lit hole's corner radius; by default it follows the target's height. */
  readonly round?: number;
  /** The screen's stage for this tip; by default its page. */
  readonly stage?: GuideStage;
  readonly line: GuideLine;
}

/** Folio says who it is before its first tip, on whichever screen that falls. */
export const HELLO: TourStep = { id: 'hello', target: null, line: 'guide.hello' };

/** `SIDE_ZONE` of the Reader_Screen's taps (`readerZoom.ts`): the outer 30 % of each side turns the page. */
const SIDE = 0.3;
/** The band of the page the tap zones are shown on, clear of the dialog below them. */
const ZONE = { y0: 0.1, y1: 0.6 } as const;

export const TOURS: { readonly [T in TourId]: readonly TourStep[] } = {
  today: [
    // the face and rank open the leaderboard, not the profile (UI review)
    { id: 'today.rank', target: 'rank', line: 'guide.today.rank' },
    // XP buys freezes on the Streak_Screen
    { id: 'today.streak', target: 'streak', line: 'guide.today.streak' },
    // Tonight's reading: the book, the minutes to its checkpoint, the goal ring and the button
    { id: 'today.book', target: 'book', line: 'guide.today.book' },
    { id: 'today.race', target: 'race', line: 'guide.today.race' },
    // "See all" also holds the weekly hunt
    { id: 'today.quests', target: 'quests', line: 'guide.today.quests' },
    // every tab but the open one is an icon alone
    { id: 'today.tabs', target: 'tabbar', line: 'guide.today.tabs' },
  ],
  reader: [
    // the two side zones that turn the page, lit and labelled together
    {
      id: 'reader.turn',
      target: 'pages',
      parts: [
        { x0: 0, x1: SIDE, ...ZONE },
        { x0: 1 - SIDE, x1: 1, ...ZONE },
      ],
      marks: ['guide.mark.back', 'guide.mark.next'],
      round: 22,
      line: 'guide.reader.turn',
    },
    // the middle zone, which zooms out to the Reader_Menu; the tips after it zoom out to show the menu
    {
      id: 'reader.menu',
      target: 'pages',
      parts: [{ x0: SIDE, x1: 1 - SIDE, ...ZONE }],
      marks: ['guide.mark.menu'],
      round: 22,
      line: 'guide.reader.menu',
    },
    { id: 'reader.menuTop', target: 'menuTop', stage: 'menu', line: 'guide.reader.menuTop' },
    // "Checkpoint in k pages" and "Page n of N · Go to"
    { id: 'reader.menuLinks', target: 'menuLinks', stage: 'menu', line: 'guide.reader.menuLinks' },
    { id: 'reader.menuTrack', target: 'menuTrack', stage: 'menu', line: 'guide.reader.menuTrack' },
    { id: 'reader.menuActions', target: 'menuActions', stage: 'menu', line: 'guide.reader.menuActions' },
    // the zoomed-out page, a tap on which zooms back in
    {
      id: 'reader.menuBack',
      target: 'pages',
      parts: [{ x0: 0.2, x1: 0.8, y0: 0.3, y1: 0.68 }],
      marks: ['guide.mark.read'],
      round: 16,
      stage: 'menu',
      line: 'guide.reader.menuBack',
    },
    { id: 'reader.word', target: 'pages', parts: [{ x0: 0.04, x1: 0.96, y0: 0.2, y1: 0.3 }], round: 12, line: 'guide.reader.word' },
    { id: 'reader.checkpoint', target: 'checkpoint', line: 'guide.reader.checkpoint' },
    { id: 'reader.goto', target: 'goto', line: 'guide.reader.goto' },
  ],
  library: [
    // the + slot and the brass plates, which open the whole shelf
    { id: 'library.upnext', target: 'upnext', line: 'guide.library.upnext' },
    { id: 'library.paper', target: 'paper', line: 'guide.library.paper' },
  ],
  race: [
    { id: 'race.track', target: 'track', line: 'guide.race.track' },
    // the Races and Leaderboard segments
    { id: 'race.tabs', target: 'compete', line: 'guide.race.tabs' },
  ],
  club: [
    // the club's name opens the Club_Sheet, the faces the members
    { id: 'club.pick', target: 'pick', line: 'guide.club.pick' },
  ],
  exchange: [
    // the dot on a Spine, and the Spine opening the Own_Book_Sheet
    { id: 'exchange.shelf', target: 'shelf', line: 'guide.exchange.shelf' },
  ],
};

/**
 * The steps to show now on `tour`: those not seen whose target is on the screen, in the tour's
 * order, with the greeting first while it has never shown. Empty when there is nothing new.
 */
export function pendingSteps(
  tour: TourId,
  seen: ReadonlySet<string>,
  present: (target: string) => boolean,
): TourStep[] {
  const steps = TOURS[tour].filter((s) => !seen.has(s.id) && (s.target === null || present(s.target)));
  if (steps.length === 0) return [];
  return seen.has(HELLO.id) ? steps : [HELLO, ...steps];
}

/** Every step id of `tour`: "Skip" marks them all seen, those still waiting for their target too. */
export function tourStepIds(tour: TourId): string[] {
  return [HELLO.id, ...TOURS[tour].map((s) => s.id)];
}

/** Every step id there is ("Show the tips again" forgets them all). */
export function allStepIds(): string[] {
  return [HELLO.id, ...Object.values(TOURS).flatMap((steps) => steps.map((s) => s.id))];
}
