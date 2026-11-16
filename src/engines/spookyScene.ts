/**
 * Each screen's cobwebs, as `build()` in design/spooky.js (lines 213 to 230) deals them (66.3, 66.4).
 * Pure: no React or React Native import.
 *
 *   const phone = $('.phone', shot), R = rng(4201 + idx * 97), id = shot.id, W = phone.clientWidth || 393;
 *   const quiet = id === 'reader' || id === 'aids';
 *   const left = R() < .5, main = cornerWeb(R, quiet ? 80 + R() * 26 : 96 + R() * 66, left);
 *   if (!quiet && R() < .3) cornerWeb(R, 56 + R() * 36, !left)
 *   if (!quiet && R() < .25) drape(R, W)
 *
 * `idx` is the screen's place among the Prototype's 52 `.shot` sections, so screen number `n` has the
 * seed `4201 + 97 × (n − 1)`. The spiders (Requirement 67) carry on drawing from the same generator
 * after the webs; `rngAfterWebs` hands them a generator at that point.
 */
import { rng, type Rng } from './rng';
import { cornerWeb, drape, type CornerWeb, type Drape } from './spookyArt';

/** The Prototype's `.shot` ids in `design/index.html` order: screen number `n` is at index `n − 1`. */
export const SPOOKY_SCREENS = [
  'welcome', 'signup', 'login', 'card', 'goal', 'comfort', 'room', 'reminder', 'firstbook',
  'today', 'streak', 'lapsed', 'quests', 'inbox',
  'library', 'shelf', 'drawer', 'book',
  'reader', 'menu', 'booksearch', 'contents', 'aids', 'checkpoint', 'write', 'done', 'finished', 'words',
  'race', 'newrace', 'raceend', 'league',
  'club', 'note', 'members', 'find', 'newclub', 'readalong', 'friend',
  'exchange', 'addpaper', 'addown', 'theirshelf', 'swapoffer', 'swapdone', 'swapchat',
  'profile', 'friends', 'seals', 'settings', 'places', 'account',
] as const;

export type SpookyScreenId = (typeof SPOOKY_SCREENS)[number];

/** `W = phone.clientWidth || 393`. */
export const PROTOTYPE_PHONE_WIDTH = 393;

/** The reading pages stay clean: one small cobweb, no second web or drape (spooky.css line 225). */
export const isQuietScreen = (screen: SpookyScreenId): boolean => screen === 'reader' || screen === 'aids';

/** The screen's number, 1 to 52. */
export const spookyScreenNumber = (screen: SpookyScreenId): number => SPOOKY_SCREENS.indexOf(screen) + 1;

/** `4201 + idx * 97`, with `idx = n − 1`. */
export const spookySeed = (screenNumber: number): number => 4201 + 97 * (screenNumber - 1);

export interface SpookyScene {
  readonly screen: SpookyScreenId;
  readonly seed: number;
  /** The Reader_Screen or the Aids_Screen. */
  readonly quiet: boolean;
  /** The screen width the drape was laid out for. */
  readonly width: number;
  /** The corner web every screen has (`main`), which a sitter spider rests in. */
  readonly main: CornerWeb;
  /** The smaller web in the other corner, drawn with probability 0.3. */
  readonly second: CornerWeb | null;
  /** The swags along the top edge, drawn with probability 0.25. */
  readonly drape: Drape | null;
  /** How many numbers the webs drew from the screen's generator. */
  readonly draws: number;
}

/** Deals the screen's webs exactly as the Prototype does for a phone `width` pt wide. */
export function spookyScene(screen: SpookyScreenId, width: number): SpookyScene {
  const seed = spookySeed(spookyScreenNumber(screen));
  const source = rng(seed);
  let draws = 0;
  const R: Rng = () => {
    draws++;
    return source();
  };
  const W = width || PROTOTYPE_PHONE_WIDTH;
  const quiet = isQuietScreen(screen);
  const left = R() < 0.5;
  const main = cornerWeb(R, quiet ? 80 + R() * 26 : 96 + R() * 66, left);
  const second = !quiet && R() < 0.3 ? cornerWeb(R, 56 + R() * 36, !left) : null;
  const swags = !quiet && R() < 0.25 ? drape(R, W) : null;
  return { screen, seed, quiet, width: W, main, second, drape: swags, draws };
}

/** A fresh generator for the screen that continues where the webs stopped, for the spiders. */
export function rngAfterWebs(scene: SpookyScene): Rng {
  const R = rng(scene.seed);
  for (let i = 0; i < scene.draws; i++) R();
  return R;
}

/** The corner webs a touch can shake, `main` first. */
export const sceneWebs = (scene: SpookyScene): readonly CornerWeb[] =>
  scene.second === null ? [scene.main] : [scene.main, scene.second];

/** `addWeb()`: a web shivers when a touch comes within `reach` of its centre. */
export const WEB_REACH_SHARE = 0.42;
/** `if (now - last > 1400)`: at most one tremble every 1.4 s per web. */
export const WEB_TREMBLE_GAP_MS = 1400;

/** The centre of a web's `S × S` box on a screen `width` pt wide (`.web` top right, `.web.l` top left). */
export function webCentre(web: CornerWeb, width: number): readonly [number, number] {
  const half = web.size / 2;
  return [web.left ? half : width - half, half];
}

/** Whether a touch at (`x`, `y`) on the screen lies within 42 % of the web's width of its centre. */
export function touchReachesWeb(web: CornerWeb, width: number, x: number, y: number): boolean {
  const [cx, cy] = webCentre(web, width);
  return Math.hypot(x - cx, y - cy) < web.size * WEB_REACH_SHARE;
}
