/**
 * The occasional effects of the Spooky_Layer (67.11 to 67.14): hatchlings that pour out of a drawer
 * or from behind a book, and dust that rises from a book. Ported from `hatchlings()`, `dustPuff()`
 * and the touch and deal triggers in design/spooky.js (lines 135 to 157, 279 to 282 and 299). Pure:
 * no React or React Native import.
 *
 *   .puff{width:5px;height:5px;border-radius:50%;filter:blur(2px);animation:puff var(--d,1.4s) ease-out forwards}
 *   @keyframes puff{from{transform:translate(0,0) scale(.6);opacity:.7}to{transform:translate(var(--dx),var(--dy)) scale(2.4);opacity:0}}
 *   .hatch{position:absolute;animation:scurry var(--d,1.2s) cubic-bezier(.25,.6,.4,1) forwards}
 *   .hatch .spdr{transform:rotate(var(--r))}
 *   @keyframes scurry{0%{transform:translate(0,0);opacity:0}8%{opacity:1}40%{transform:translate(calc(var(--dx)*.45),calc(var(--dy)*.4))}
 *                     55%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.46))}85%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
 *
 * The Prototype draws with `Math.random`; the caller passes the source so tests can drive it.
 */
import type { RarityGate } from './rarityGate';
import type { Rng } from './rng';
import { f } from './spookyArt/num';

/** A box in the layer's coordinates. */
export interface EffectBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What a touch or a deal sets off: dust, a number of hatchlings, or nothing. */
export type SpookyEffect = { readonly kind: 'dust' } | { readonly kind: 'hatchlings'; readonly count: number } | null;

/** `rare('spiders', .3, 30000, 75000)` and its kin. */
export const SPIDERS_QUIET: readonly [number, number] = [30000, 75000];
export const DUST_QUIET: readonly [number, number] = [9000, 24000];

/** A catalogue drawer: `rare('spiders', .3, ...)` pours `3 + floor(random × 3)` hatchlings. */
export function drawerEffect(gate: RarityGate, random: Rng): SpookyEffect {
  if (!gate.ask('spiders', 0.3, SPIDERS_QUIET[0], SPIDERS_QUIET[1])) return null;
  return { kind: 'hatchlings', count: 3 + Math.floor(random() * 3) };
}

/** A Spine or Faceout: dust (p 0.3), and when the dust does not rise, two hatchlings (p 0.06). */
export function bookEffect(gate: RarityGate): SpookyEffect {
  if (gate.ask('dust', 0.3, DUST_QUIET[0], DUST_QUIET[1])) return { kind: 'dust' };
  if (gate.ask('spiders', 0.06, SPIDERS_QUIET[0], SPIDERS_QUIET[1])) return { kind: 'hatchlings', count: 2 };
  return null;
}

/** `++deals > 1 && rare('dust', .5, ...)`: every deal after the first may raise dust (`deals` counts this one). */
export function dealEffect(gate: RarityGate, deals: number): SpookyEffect {
  if (deals <= 1 || !gate.ask('dust', 0.5, DUST_QUIET[0], DUST_QUIET[1])) return null;
  return { kind: 'dust' };
}

/** `if (LITE) n = Math.ceil(n * .6)`: a phone pours fewer hatchlings. */
export const LITE_HATCH_SHARE = 0.6;
export const hatchlingCount = (n: number): number => Math.ceil(n * LITE_HATCH_SHARE);

/** `for (let i = LITE ? 3 : 4; ...)`: a phone raises 3 puffs. */
export const LITE_PUFFS = 3;

export interface HatchlingPlan {
  /** The hatchling box's top left. */
  readonly left: number;
  readonly top: number;
  readonly dx: number;
  readonly dy: number;
  /** `--r` in degrees: the hatchling faces its way. */
  readonly rotate: number;
  readonly seconds: number;
  readonly delay: number;
}

/** `hatchlings(from, n)` on a phone: each scurries 50 to 160 pt away, downward, from the lower part of `box`. */
export function planHatchlings(box: EffectBox, n: number, random: Rng): HatchlingPlan[] {
  const out: HatchlingPlan[] = [];
  for (let i = hatchlingCount(n); i > 0; i--) {
    const a = random() * Math.PI * 2;
    const dist = 50 + random() * 110;
    const dx = Math.cos(a) * dist;
    const dy = Math.abs(Math.sin(a)) * dist * 0.9 + 14;
    const left = f(box.x + box.width * (0.2 + random() * 0.6));
    const top = f(box.y + box.height * (0.55 + random() * 0.4));
    const rotate = f((Math.atan2(dy, dx) * 180) / Math.PI + 90);
    const seconds = f(0.9 + random() * 0.9);
    const delay = f(random() * 0.25);
    out.push({ left, top, dx: f(dx), dy: f(dy), rotate, seconds, delay });
  }
  return out;
}

export interface PuffPlan {
  /** The 5 × 5 puff's top left. */
  readonly left: number;
  readonly top: number;
  readonly dx: number;
  readonly dy: number;
  readonly seconds: number;
}

/** `dustPuff(from)` on a phone: 3 puffs along the top 6 pt of `box`, rising 8 to 28 pt. */
export function planPuffs(box: EffectBox, random: Rng): PuffPlan[] {
  const out: PuffPlan[] = [];
  for (let i = LITE_PUFFS; i > 0; i--) {
    const left = f(box.x + random() * box.width);
    const top = f(box.y + random() * 6);
    const dx = f((random() - 0.5) * 30);
    const dy = f(-8 - random() * 20);
    const seconds = f(1.1 + random() * 0.8);
    out.push({ left, top, dx, dy, seconds });
  }
  return out;
}

// ---------------------------------------------------------------- poses on the UI thread

/** The y of a CSS `cubic-bezier(x1, y1, x2, y2)` timing function at time `t` in [0, 1]. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Solve x(u) = t for u by bisection (x is monotonic for 0 ≤ x1, x2 ≤ 1), then return y(u).
  let lo = 0;
  let hi = 1;
  let u = t;
  for (let i = 0; i < 24; i++) {
    u = (lo + hi) / 2;
    const v = 1 - u;
    const x = 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u;
    if (x < t) lo = u;
    else hi = u;
  }
  u = (lo + hi) / 2;
  const v = 1 - u;
  return 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u;
}

/** `cubic-bezier(.25,.6,.4,1)`, applied to each keyframe interval of `scurry`. */
const SCURRY_EASE = [0.25, 0.6, 0.4, 1] as const;

/** Linear keyframes `[offset, value]` with the scurry timing function inside each interval. */
function scurryThrough(keys: readonly (readonly [number, number])[], p: number): number {
  'worklet';
  for (let i = 1; i < keys.length; i++) {
    const [a, va] = keys[i - 1];
    const [b, vb] = keys[i];
    if (p <= b) {
      const e = cubicBezier(SCURRY_EASE[0], SCURRY_EASE[1], SCURRY_EASE[2], SCURRY_EASE[3], (p - a) / (b - a));
      return va + (vb - va) * e;
    }
  }
  return keys[keys.length - 1][1];
}

const SCURRY_X: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.4, 0.45],
  [0.55, 0.5],
  [1, 1],
];
const SCURRY_Y: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.4, 0.4],
  [0.55, 0.46],
  [1, 1],
];
const SCURRY_OPACITY: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.08, 1],
  [0.85, 1],
  [1, 0],
];

export interface EffectPose {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly opacity: number;
}

/**
 * A hatchling at `p` of its run (linear time, 0 to 1). Before its delay is over (`p < 0`) it shows
 * where it starts at full opacity, as the CSS animation with no backwards fill does.
 */
export function scurryPose(p: number, dx: number, dy: number): EffectPose {
  'worklet';
  if (p < 0) return { x: 0, y: 0, scale: 1, opacity: 1 };
  const q = Math.min(1, p);
  return {
    x: dx * scurryThrough(SCURRY_X, q),
    y: dy * scurryThrough(SCURRY_Y, q),
    scale: 1,
    opacity: scurryThrough(SCURRY_OPACITY, q),
  };
}

/** `ease-out`, the puff's timing function. */
export const PUFF_EASE = [0, 0, 0.58, 1] as const;
/** The puff at eased progress `e`: from `scale(.6)` at 0.7 to `translate(dx, dy) scale(2.4)` at 0. */
export function puffPose(e: number, dx: number, dy: number): EffectPose {
  'worklet';
  return { x: dx * e, y: dy * e, scale: 0.6 + 1.8 * e, opacity: 0.7 * (1 - e) };
}
