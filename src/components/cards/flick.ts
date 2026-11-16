/**
 * The candle flame's `flick` keyframes (app.css:440, 12.5) as a pure worklet function of the cycle phase.
 *
 *   @keyframes flick{0%,100%{transform:scale(1) rotate(-1deg)}25%{transform:scale(1.05,.95) rotate(2deg)}
 *                    50%{transform:scale(.96,1.06) rotate(-2deg)}75%{transform:scale(1.03,.98) rotate(1deg)}}
 *   .candle .flame{transform-origin:50% 100%;animation:flick 3.2s ease-in-out infinite}
 *
 * CSS applies `ease-in-out` (cubic-bezier(.42,0,.58,1)) to each keyframe interval, not to the whole cycle.
 */

/** One cycle, `3.2s`. */
export const FLICK_MS = 3200;

export interface FlickPose {
  readonly scaleX: number;
  readonly scaleY: number;
  /** Degrees, positive clockwise. */
  readonly rotate: number;
}

const KEYS: readonly FlickPose[] = [
  { scaleX: 1, scaleY: 1, rotate: -1 },
  { scaleX: 1.05, scaleY: 0.95, rotate: 2 },
  { scaleX: 0.96, scaleY: 1.06, rotate: -2 },
  { scaleX: 1.03, scaleY: 0.98, rotate: 1 },
  { scaleX: 1, scaleY: 1, rotate: -1 },
];

/** The flame under the Motion_Policy: upright, scale 1, no rotation (12.6). */
export const CALM_FLAME: FlickPose = { scaleX: 1, scaleY: 1, rotate: 0 };

/** CSS `cubic-bezier(x1, y1, x2, y2)` at progress `t`, solved for x by Newton steps then bisection. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const xAt = (s: number) => ((ax * s + bx) * s + cx) * s;
  let s = t;
  for (let i = 0; i < 8; i++) {
    const err = xAt(s) - t;
    if (Math.abs(err) < 1e-7) return ((ay * s + by) * s + cy) * s;
    const d = (3 * ax * s + 2 * bx) * s + cx;
    if (Math.abs(d) < 1e-6) break;
    s -= err / d;
  }
  let lo = 0;
  let hi = 1;
  s = t;
  for (let i = 0; i < 40; i++) {
    const x = xAt(s);
    if (Math.abs(x - t) < 1e-7) break;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return ((ay * s + by) * s + cy) * s;
}

/**
 * The Spooky_Theme flame guttering (68.6), spooky.css:
 *
 *   .gutter .flame { animation: gutter .18s linear infinite alternate }
 *   @keyframes gutter { from { transform: scale(.78,.6) rotate(-7deg); opacity: .75 }
 *                       to { transform: scale(.9,.72) rotate(6deg); opacity: .95 } }
 */
export const GUTTER_MS = 180;

export interface GutterPose extends FlickPose {
  readonly opacity: number;
}

const GUTTER_FROM: GutterPose = { scaleX: 0.78, scaleY: 0.6, rotate: -7, opacity: 0.75 };
const GUTTER_TO: GutterPose = { scaleX: 0.9, scaleY: 0.72, rotate: 6, opacity: 0.95 };

/** The guttering flame at `t` from 0 (`from`) to 1 (`to`); the alternation runs `t` back and forth. */
export function gutterPose(t: number): GutterPose {
  'worklet';
  const e = Math.min(1, Math.max(0, t));
  return {
    scaleX: GUTTER_FROM.scaleX + (GUTTER_TO.scaleX - GUTTER_FROM.scaleX) * e,
    scaleY: GUTTER_FROM.scaleY + (GUTTER_TO.scaleY - GUTTER_FROM.scaleY) * e,
    rotate: GUTTER_FROM.rotate + (GUTTER_TO.rotate - GUTTER_FROM.rotate) * e,
    opacity: GUTTER_FROM.opacity + (GUTTER_TO.opacity - GUTTER_FROM.opacity) * e,
  };
}

/** The flame's pose at `phase` in [0, 1) of the cycle. */
export function flickPose(phase: number): FlickPose {
  'worklet';
  const p = ((phase % 1) + 1) % 1;
  const seg = Math.min(3, Math.floor(p * 4));
  const e = cubicBezier(0.42, 0, 0.58, 1, p * 4 - seg);
  const a = KEYS[seg];
  const b = KEYS[seg + 1];
  return {
    scaleX: a.scaleX + (b.scaleX - a.scaleX) * e,
    scaleY: a.scaleY + (b.scaleY - a.scaleY) * e,
    rotate: a.rotate + (b.rotate - a.rotate) * e,
  };
}
