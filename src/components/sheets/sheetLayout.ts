/**
 * Bottom_Sheet geometry and timing from `app.css` (18.2, 18.9). Pure: no React or React Native import.
 *
 *   .sheet{position:absolute;inset:auto 0 0 0;z-index:8;transform:translateY(105%);visibility:hidden;
 *          transition:transform .32s cubic-bezier(.2,.9,.3,1),visibility 0s .32s}
 *   .sheet.open{transform:none;visibility:visible;transition:transform .32s cubic-bezier(.2,.9,.3,1)}
 *   .opts-sheet{max-height:calc(100% - 36px)}
 */

/** `transition: transform .32s` (18.2); the sheet stays drawn this long after it starts closing. */
export const SHEET_MS = 320;
/** `cubic-bezier(.2,.9,.3,1)`. */
export const SHEET_BEZIER = [0.2, 0.9, 0.3, 1] as const;
/** `translateY(105%)`: the closed position, as a share of the sheet's own height. */
export const CLOSED_SHIFT = 1.05;
/** `.sheet { z-index: 8 }`, above `.tabs { z-index: 7 }`. */
export const SHEET_Z = 8;
/** `max-height: calc(100% - 36px)`: the sheet's top stays this far below the top of the screen. */
export const TOP_GAP = 36;

/** Downward shift of a sheet `height` pt tall at `progress` (0 closed, 1 open). */
export function sheetShift(progress: number, height: number): number {
  'worklet';
  return (1 - progress) * CLOSED_SHIFT * height;
}

/**
 * Scroll offset that shows the band `[top, top + height]` inside a viewport `viewport` pt tall now
 * scrolled to `offset`, or null when the band is already fully shown. A band taller than the
 * viewport shows its top.
 */
export function revealOffset(top: number, height: number, offset: number, viewport: number): number | null {
  if (top < offset) return top;
  if (top + height > offset + viewport) return Math.min(top, top + height - viewport);
  return null;
}
