/**
 * The Reader_Screen's page strip and zoomed-out view, as the earlier reader (`cread-original`) drew
 * them: pages side by side a gutter apart, and a zoomed-out view that shrinks the strip in place and
 * lifts it, so the pages either side show at the edges with the menu around them.
 */
import { Easing } from 'react-native-reanimated';

/** Gutter between pages, in page points (`cread-original/src/app/reader/[bookId].tsx:55`). */
export const PAGE_GAP = 48;

/** The zoom toggle: a 240 ms ease-out, not a spring (`[bookId].tsx:48-49`). */
export const ZOOM_MS = 240;
export const ZOOM_EASE = Easing.out(Easing.cubic);

/** The page's corner radius as it appears once zoomed out (`reader-page-view.tsx:19`). */
export const ZOOMED_RADIUS = 10;

/** Window width from which the tablet sizes apply (`cread-original/src/theme/layout.ts:8`). */
const TABLET_BREAKPOINT = 768;

export interface ZoomMetrics {
  /** The strip's scale when zoomed out. */
  readonly scale: number;
  /** How far the zoomed-out strip is lifted, in points. */
  readonly lift: number;
}

/** `readerZoomScale` / `readerZoomTranslateY`: phone 0.63 / -32, tablet 0.68 / -40 (`layout.ts:85-86, 113-114`). */
export function zoomMetrics(windowWidth: number): ZoomMetrics {
  return windowWidth >= TABLET_BREAKPOINT ? { scale: 0.68, lift: -40 } : { scale: 0.63, lift: -32 };
}

/**
 * A release turns the page when it is fast enough, else when it has passed half a pitch: the
 * earlier reader's paging (`snapToInterval` with `disableIntervalMomentum` and a fast deceleration)
 * moves at most one page, in the direction of a flick or to the nearest page after a slow drag.
 */
export const TURN_VELOCITY = 300;

/** Past the first or last page the strip follows the finger at this share (the overscroll give). */
export const EDGE_GIVE = 0.3;

/**
 * A vertical flick opens (up) or closes (down) the zoomed-out view (`[bookId].tsx:432-446`). The
 * earlier reader used a Fling gesture; here one pan takes both axes, and a vertical release this
 * fast or this long counts as the flick.
 */
export const FLING_VELOCITY = 600;
export const FLING_DISTANCE = 80;

/** The tap zones across the page: previous, menu, next, 3 : 4 : 3 (`[bookId].tsx:624-629`). */
export const SIDE_ZONE = 0.3;

/** Which zone a tap at `x` across a page `width` wide falls in. */
export function tapZone(x: number, width: number): -1 | 0 | 1 {
  if (x < width * SIDE_ZONE) return -1;
  if (x > width * (1 - SIDE_ZONE)) return 1;
  return 0;
}

/**
 * Where a release asks the strip to go: one page on (1), one page back (-1) or where it was (0).
 * Past half a pitch the pull decides; short of it a flick does, only in the direction of the pull,
 * so a stray reading at the release never turns the page the other way.
 */
export function releaseTurn(translation: number, velocity: number, pitch: number): -1 | 0 | 1 {
  'worklet';
  if (translation < -pitch / 2) return 1;
  if (translation > pitch / 2) return -1;
  if (translation < 0 && velocity < -TURN_VELOCITY) return 1;
  if (translation > 0 && velocity > TURN_VELOCITY) return -1;
  return 0;
}
