// Number helpers shared by the spooky art generators, ported from design/spooky.js (lines 9 and 12).

/** `f()` of `spooky.js`: rounds to one decimal and returns a number, so `-0.04` becomes `-0` and prints as `0`. */
export const f = (n: number): number => +n.toFixed(1);

/** `rad()` of `spooky.js`: degrees to radians. */
export const rad = (a: number): number => (a * Math.PI) / 180;

/** A point as `[x, y]`. */
export type Point = readonly [x: number, y: number];

/** An SVG `<circle>`. */
export interface SvgCircle {
  cx: number;
  cy: number;
  r: number;
}

/** An SVG `<ellipse>`. */
export interface SvgEllipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/** One `<stop>` of an SVG gradient. */
export interface GradientStop {
  offset: number;
  color: string;
}

/** An SVG `<radialGradient>`; `cx`, `cy` and `r` are percentages of the bounding box, as written in the Prototype. */
export interface RadialGradientArt {
  id: string;
  cx: string;
  cy: string;
  r: string;
  stops: readonly GradientStop[];
}
