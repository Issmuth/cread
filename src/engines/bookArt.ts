/**
 * A book's Spine from whatever pictures it comes with (UI review, 27 Nov 2026). The one place a
 * `SpineSpec` is put together, so the Mock_Backend's catalogue and a real backend's books are parsed
 * alike:
 *
 * - a spine image (`spine`) is the Spine's face as it is;
 * - without one, a window of the cover (`cover`, `strip`) is, with the title printed over it in the
 *   strip's ink; a `strip` the backend has not worked out cuts at the cover's left edge;
 * - without either, the Spine is the book's cloth colour with its printed title.
 *
 * The Spine is as wide as the book is thick (`spineWidth`) and its head bows more the thicker it is
 * (`domeRise`). Pure: no React or React Native import.
 */
import type { CoverRef, CoverStrip, Hex, SpineImageRef, SpineSpec } from '@/domain';

/**
 * A Spine's width in points from the book's pages: 12 + 0.9 √pages, kept within 16 to 44, so The
 * Yellow Wallpaper (28 pages) stands 17 wide, Crime and Punishment (430) 31 and Les Misérables (1,463) 44.
 */
export function spineWidth(pages: number): number {
  return Math.min(44, Math.max(16, Math.round(12 + 0.9 * Math.sqrt(Math.max(0, pages)))));
}

/** The narrowest and widest Spines `spineWidth` gives. */
const THIN = 16;
const THICK = 44;
/** How high the head rises in its middle, as a share of the width, on the thinnest and the thickest Spine. */
export const DOME_SHARE_THIN = 0.05;
export const DOME_SHARE_THICK = 0.08;

/**
 * How high a Spine's head rises in its middle, in points. A binder rounds a thick text block more than
 * a thin one, so the share of the width grows with the width, from 5 % on the thinnest Spine to 8 % on
 * the thickest: 0.8 pt on a 16 pt Spine, 2 pt on a 31 pt one, 3.5 pt on a 44 pt one.
 */
export function domeRise(w: number): number {
  const t = Math.min(1, Math.max(0, (w - THIN) / (THICK - THIN)));
  return w * (DOME_SHARE_THIN + (DOME_SHARE_THICK - DOME_SHARE_THIN) * t);
}

/** Everything a book may come with that a Spine is made from. */
export interface SpineSource {
  readonly title: string;
  readonly pages: number;
  /** The Spine's height in points. */
  readonly h: number;
  /** The cloth and title colours, for a Spine with no picture (and under one while it loads). */
  readonly colours: readonly [cloth: Hex, title: Hex];
  /** The book's own spine image, when it has one. */
  readonly spine?: SpineImageRef;
  /** The book's cover. */
  readonly cover?: CoverRef;
  /** Where a Spine is cut from the cover, when known. */
  readonly strip?: CoverStrip;
  readonly lean?: boolean;
}

/** A book's `SpineSpec` from what it comes with (see the file comment). */
export function makeSpine(source: SpineSource): SpineSpec {
  const { title, pages, h, colours, spine, cover, strip, lean } = source;
  const fromCover = spine === undefined && cover !== undefined;
  // a strip's own colours suit the window shown, and its ink was picked to read on it
  const [cloth, titleColour] = fromCover && strip !== undefined ? [strip.cloth, strip.ink] : colours;
  return {
    w: spineWidth(pages),
    h,
    title,
    cloth,
    titleColour,
    ...(lean ? { lean } : {}),
    ...(spine !== undefined
      ? { art: { kind: 'spine', image: spine } }
      : cover !== undefined
        ? { art: { kind: 'cover', cover, ...(strip !== undefined ? { strip } : {}) } }
        : {}),
  };
}

/** The window of a cover with no strip worked out: its left edge, at a 2:3 cover's proportions. */
export const DEFAULT_STRIP: Pick<CoverStrip, 'x' | 'y' | 'zoom' | 'aspect'> = { x: 0, y: 0.5, zoom: 1, aspect: 2 / 3 };

/**
 * Where a cover is drawn behind a `w` × `h` Spine so the Spine shows the strip's window: the cover's
 * size (`zoom` times the Spine's height, at the cover's proportions, and never narrower than the
 * Spine) and its offset, the window's centre on the Spine's centre and kept within the cover.
 */
export function coverWindow(
  strip: Pick<CoverStrip, 'x' | 'y' | 'zoom' | 'aspect'> | undefined,
  w: number,
  h: number
): { readonly left: number; readonly top: number; readonly width: number; readonly height: number } {
  const s = strip ?? DEFAULT_STRIP;
  let height = h * Math.max(1, s.zoom);
  let width = height * s.aspect;
  if (width < w) {
    height *= w / width;
    width = w;
  }
  const clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  return { left: clamp(w / 2 - s.x * width, w - width), top: clamp(h / 2 - s.y * height, h - height), width, height };
}
