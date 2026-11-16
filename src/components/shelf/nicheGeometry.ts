/**
 * Pure arithmetic of the shelf objects: a scrolling Niche's row ends, snap offsets and edge shades
 * (13.2, 13.9), and the Faceout bookmark (13.5). No React or React Native import.
 */

/** Size tokens of `.niche`, `.niche::before` and `.niche::after` the row ends are made of. */
export interface NicheEndSizes {
  readonly nichePaddingHorizontal: number;
  readonly nicheGap: number;
  readonly nicheBeforeMarginLeft: number;
  readonly nicheBeforeWidth: number;
  readonly nicheBeforeMarginRight: number;
  readonly nicheAfterMarginLeft: number;
  readonly nicheAfterWidth: number;
  readonly nicheAfterMarginRight: number;
}

/**
 * Space before the first and after the last object of a scrolling Niche's row. The shades
 * `.niche::before` and `::after` are flex items of the row (`margin: 0 -43px 0 -14px`, 40 pt wide, then
 * the 3 pt gap), so with the 14 pt padding they leave `14 − 14 + 40 − 43 + 3 = 0`: the row starts and
 * ends at the rim's inner edge, as Chrome lays the Prototype out (a Faceout's own 2 pt margin aside).
 * A Shelf_Screen Niche hides the shades (`.bookcase.full .niche::before { display: none }`) and keeps
 * its padding.
 */
export function scrollRowEnds(s: NicheEndSizes): { readonly start: number; readonly end: number } {
  return {
    start: s.nichePaddingHorizontal + s.nicheBeforeMarginLeft + s.nicheBeforeWidth + s.nicheBeforeMarginRight + s.nicheGap,
    end: s.nicheGap + s.nicheAfterMarginLeft + s.nicheAfterWidth + s.nicheAfterMarginRight + s.nichePaddingHorizontal,
  };
}

/**
 * `scroll-snap-align: start` with `scroll-padding: 0 14px`: the offsets where an object starts `inset`
 * pt inside the rim, clamped to the scroll range, plus both ends of the range; ascending, no repeats.
 */
export function nicheSnapOffsets(
  starts: readonly number[],
  contentWidth: number,
  viewportWidth: number,
  inset: number,
): number[] {
  const max = Math.max(0, contentWidth - viewportWidth);
  const offsets = new Set<number>([0, max]);
  for (const x of starts) offsets.add(Math.min(max, Math.max(0, x - inset)));
  return [...offsets].sort((a, b) => a - b);
}

/** How much of the row may hide beyond an end before that end's shade shows (`shelfEnds` in app.js). */
export const SHADE_SLACK = 12;

export interface NicheShades {
  /** `.less`: the left shade. */
  readonly less: boolean;
  /** `.more`: the right shade. */
  readonly more: boolean;
}

/** `shelfEnds()`: `more` while `scrollLeft < max − 12`, `less` while `scrollLeft > 12`. */
export function nicheShades(scrollX: number, contentWidth: number, viewportWidth: number): NicheShades {
  const max = contentWidth - viewportWidth;
  return { less: scrollX > SHADE_SLACK, more: scrollX < max - SHADE_SLACK };
}

/** The bookmark tab's figure: round(100 × p / P) (13.5). */
export function bookmarkPercent(page: number, pages: number): number {
  return pages > 0 ? Math.round((100 * page) / pages) : 0;
}
