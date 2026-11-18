/**
 * The Checkpoint_Screen's cut-corner shapes (app.css:230-233), as SVG polygon points for a box of
 * `w` × `h` at (`x`, `y`):
 *
 *   .plate  { clip-path: polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%) }
 *   .dialog { clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px),
 *                                calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px) }
 *
 * The inner `span` and `p` take `clip-path: inherit`: the same polygon measured on their own box.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
export type CutShape = 'plate' | 'dialog';

/** `13px` of the `.plate` polygon and `12px` of the `.dialog` polygon. */
export const CUT: Readonly<Record<CutShape, number>> = { plate: 13, dialog: 12 };

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The polygon's corners in order, clockwise from the top left cut. */
export function cutCorners(shape: CutShape, { x, y, w, h }: Box): (readonly [number, number])[] {
  const c = CUT[shape];
  if (shape === 'plate') {
    return [
      [x + c, y],
      [x + w - c, y],
      [x + w, y + h / 2],
      [x + w - c, y + h],
      [x + c, y + h],
      [x, y + h / 2],
    ];
  }
  return [
    [x + c, y],
    [x + w - c, y],
    [x + w, y + c],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c, y + h],
    [x, y + h - c],
    [x, y + c],
  ];
}

/** The SVG `points` attribute of the polygon. */
export function cutPoints(shape: CutShape, box: Box): string {
  return cutCorners(shape, box)
    .map(([px, py]) => `${px},${py}`)
    .join(' ');
}

/** The box `inset` pt inside `box` on every side (the 2 pt `padding` of `.plate` and `.dialog`). */
export function insetBox({ x, y, w, h }: Box, inset: number): Box {
  return { x: x + inset, y: y + inset, w: Math.max(0, w - 2 * inset), h: Math.max(0, h - 2 * inset) };
}
