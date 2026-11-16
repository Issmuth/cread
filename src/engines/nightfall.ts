/**
 * Theme transition engine (4.4, 4.5, 4.10): the nightfall and dawn timings, the bats' random flights
 * and the wing flap geometry. Pure: no React or React Native.
 *
 * Ported from `design/spooky.js` (`bats()` and `window.spookyTransition`, the "nightfall" section)
 * and `design/spooky.css` (`.nightfall`, `.fbat`, `@keyframes batfly`, `batbob`, `flap`):
 *
 *   .nightfall{...;opacity:0;transition:opacity .55s ease-in}
 *   .nightfall.dawn{...;transition-duration:.3s}
 *   .fbat{...;animation:batfly var(--d,2s) linear var(--dl,0s) both}
 *   .fbat svg{...;animation:batbob .46s ease-in-out infinite alternate}   @keyframes batbob{to{translate:0 -16px}}
 *   .fbat .wing{transform-box:fill-box;animation:flap .12s ease-in-out infinite alternate}
 *   .fbat .wing.l{transform-origin:100% 45%}.fbat .wing.r{transform-origin:0 45%}
 *   @keyframes flap{from{transform:scaleX(1)}to{transform:scaleX(.3) skewY(-14deg)}}
 *
 *   if (to) setTimeout(() => bats(LITE ? 6 : 10), 220);
 *   setTimeout(() => { apply(); changing = false; veil.classList.remove('on'); setTimeout(() => veil.remove(), 800); }, to ? 640 : 330);
 */

export type ThemeTransitionKind = 'nightfall' | 'dawn';

/** `transition: opacity .55s` (`.nightfall`) and `.3s` (`.nightfall.dawn`), both ways. */
export const VEIL_FADE_MS: Readonly<Record<ThemeTransitionKind, number>> = { nightfall: 550, dawn: 300 };
/** `to ? 640 : 330`: when the new theme is applied and the veil starts to fade out. */
export const APPLY_AT_MS: Readonly<Record<ThemeTransitionKind, number>> = { nightfall: 640, dawn: 330 };
/** `setTimeout(() => veil.remove(), 800)` after the theme is applied. */
export const VEIL_REMOVE_AFTER_APPLY_MS = 800;
/** `setTimeout(() => bats(...), 220)`: nightfall only. */
export const BATS_AT_MS = 220;
/** `bats(LITE ? 6 : 10)`: a phone is `LITE`. */
export const BAT_COUNT = 6;
/** `BAT`: `<svg viewBox="-40 -22 80 40" width="80" height="40">`. */
export const BAT_WIDTH = 80;
export const BAT_HEIGHT = 40;
/** `batbob .46s` to `translate: 0 -16px`. */
export const BAT_BOB_MS = 460;
export const BAT_BOB_Y = -16;
/** `flap .12s` to `scaleX(.3) skewY(-14deg)`. */
export const WING_FLAP_MS = 120;
export const WING_FLAP_SCALE_X = 0.3;
export const WING_FLAP_SKEW_Y_DEG = -14;
/** `filter: blur(${s > 1.3 ? 1.5 : 0}px)`. */
export const BAT_BLUR_ABOVE_SCALE = 1.3;
export const BAT_BLUR_PX = 1.5;
/** CSS `ease-in` and `ease-in-out` as cubic-bezier control points. */
export const EASE_IN = [0.42, 0, 1, 1] as const;
export const EASE_IN_OUT = [0.42, 0, 0.58, 1] as const;

export function transitionKind(target: 'day' | 'spooky'): ThemeTransitionKind {
  return target === 'spooky' ? 'nightfall' : 'dawn';
}

/** `const f = n => +n.toFixed(1)` in `spooky.js`: every bat value is written to CSS through it. */
export function f(n: number): number {
  return +n.toFixed(1);
}

export interface BatFlight {
  /** `--x0`, `--y0` to `--x1`, `--y1` in pt: the `.fbat` box's translation, start to end. */
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  /** `--s`: scale of the 80 × 40 bat about its centre. */
  readonly scale: number;
  /** `--d` and `--dl` in ms. */
  readonly durationMs: number;
  readonly delayMs: number;
  readonly opacity: number;
  /** `filter: blur(...)` in pt, before the scale. */
  readonly blur: number;
}

/**
 * `bats(n)` with the screen `W × H`, drawing `random()` in the Prototype's order: `s` and `y0` in the
 * declaration, then `--x0`, `--y1`, `--d`, `--dl` and `opacity` as the template literal reads them.
 */
export function batFlights(n: number, W: number, H: number, random: () => number = Math.random): BatFlight[] {
  const flights: BatFlight[] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.35 + random() * 1.5;
    const y0 = H * (0.25 + random() * 0.85);
    const x0 = f(-120 - random() * 300);
    const y1 = f(y0 - H * (0.3 + random() * 0.6));
    const d = f(1.1 + random() * 1.3);
    const dl = f(random() * 0.7);
    const opacity = f(0.55 + random() * 0.45);
    flights.push({
      x0,
      y0: f(y0),
      x1: f(W + 160),
      y1,
      scale: f(s),
      // `--d` and `--dl` are seconds with one decimal; rounding removes float noise from the * 1000.
      durationMs: Math.round(d * 1000),
      delayMs: Math.round(dl * 1000),
      opacity,
      blur: s > BAT_BLUR_ABOVE_SCALE ? BAT_BLUR_PX : 0,
    });
  }
  return flights;
}

/** An absolute `M` / `C` / `Z` path as commands and their flat `x, y` coordinates. */
export interface WingShape {
  readonly commands: readonly ('M' | 'C' | 'Z')[];
  readonly coords: readonly number[];
  /** The x of `transform-origin` on the fill box: 100 % for the left wing, 0 for the right. */
  readonly originX: number;
}

const POINTS_PER_COMMAND = { M: 1, C: 3, Z: 0 } as const;

function parseAbsolutePath(d: string): { commands: ('M' | 'C' | 'Z')[]; coords: number[] } {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const commands: ('M' | 'C' | 'Z')[] = [];
  const coords: number[] = [];
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd !== 'M' && cmd !== 'C' && cmd !== 'Z') throw new Error(`wing path: unsupported command ${cmd}`);
    commands.push(cmd);
    for (let k = 0; k < POINTS_PER_COMMAND[cmd] * 2; k++) {
      const v = Number(tokens[i++]);
      if (!Number.isFinite(v)) throw new Error('wing path: missing coordinate');
      coords.push(v);
    }
  }
  return { commands, coords };
}

/** Roots in (0, 1) of `a t² + b t + c`. */
function unitRoots(a: number, b: number, c: number): number[] {
  if (Math.abs(a) < 1e-12) return Math.abs(b) < 1e-12 ? [] : [-c / b].filter((t) => t > 0 && t < 1);
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const sq = Math.sqrt(disc);
  return [(-b + sq) / (2 * a), (-b - sq) / (2 * a)].filter((t) => t > 0 && t < 1);
}

/** Exact horizontal extent of the path's geometry (the SVG fill box), cubic extrema included. */
export function pathXExtent(commands: readonly ('M' | 'C' | 'Z')[], coords: readonly number[]): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  let at = 0;
  let px = 0;
  const take = (x: number) => {
    min = Math.min(min, x);
    max = Math.max(max, x);
  };
  for (const cmd of commands) {
    if (cmd === 'M') {
      px = coords[at];
      take(px);
      at += 2;
    } else if (cmd === 'C') {
      const [x1, x2, x3] = [coords[at], coords[at + 2], coords[at + 4]];
      const A = x1 - px;
      const B = x2 - x1;
      const C = x3 - x2;
      for (const t of unitRoots(A - 2 * B + C, 2 * (B - A), A)) {
        const u = 1 - t;
        take(u * u * u * px + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3);
      }
      take(x3);
      px = x3;
      at += 6;
    }
  }
  return [min, max];
}

/** Parses a bat wing; `side` picks `transform-origin` 100 % (`.wing.l`) or 0 (`.wing.r`) of its fill box. */
export function parseWing(d: string, side: 'left' | 'right'): WingShape {
  const { commands, coords } = parseAbsolutePath(d);
  const [minX, maxX] = pathXExtent(commands, coords);
  return { commands, coords, originX: side === 'left' ? maxX : minX };
}

/**
 * The wing's path at `progress` (0 to 1, already eased) of `@keyframes flap`. CSS pads `scaleX(1)` to
 * `scaleX(1) skewY(0)` and interpolates each function, so `scaleX(sx) skewY(θ)` about the origin
 * maps `(x, y)` to `(ox + sx·(x − ox), y + tan θ·(x − ox))`; the origin's y drops out.
 */
export function flapWingPath(wing: WingShape, progress: number): string {
  'worklet';
  const sx = 1 + (WING_FLAP_SCALE_X - 1) * progress;
  const k = Math.tan(((WING_FLAP_SKEW_Y_DEG * progress) / 180) * Math.PI);
  const ox = wing.originX;
  let out = '';
  let at = 0;
  for (let i = 0; i < wing.commands.length; i++) {
    const cmd = wing.commands[i];
    out += cmd;
    const points = cmd === 'M' ? 1 : cmd === 'C' ? 3 : 0;
    for (let p = 0; p < points; p++) {
      const x = wing.coords[at];
      const y = wing.coords[at + 1];
      at += 2;
      // Three decimals keep the string free of exponents, which some path parsers reject.
      const nx = Math.round((ox + sx * (x - ox)) * 1000) / 1000;
      const ny = Math.round((y + k * (x - ox)) * 1000) / 1000;
      out += `${p === 0 ? '' : ' '}${nx === 0 ? 0 : nx} ${ny === 0 ? 0 : ny}`;
    }
  }
  return out;
}
