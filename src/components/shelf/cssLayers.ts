/**
 * Geometry of the Prototype's CSS background layers, for the shelf objects that draw them in SVG
 * (a Spine's `--deco`, the Faceout's sheen and page block, the Niche's floor shade). Pure: no React or
 * React Native import.
 *
 * - `placeLayer` resolves `background-position` / `background-size` (`0 9px`, `left 0 bottom 26px`,
 *   `50% 16.5px`, `0 calc(100% - 12px)` with `100% 3px`, `8px 8px`) to a rectangle inside the box.
 * - `gradientLine` is the CSS gradient line of an angle over a rectangle (CSS Images 3, 3.1.1).
 * - `resolveStops` fixes up colour stop positions as CSS does (missing first 0 %, missing last 100 %,
 *   positions never decrease, runs without a position spread evenly) and returns them in pt.
 * - `premultipliedStops` turns resolved stops into SVG stops that blend as CSS does, in premultiplied
 *   alpha: an end at alpha 0 takes the other end's colour, and a segment between two partly
 *   transparent colours is split into steps computed in premultiplied space.
 */
import type { GradientStop } from '@/theme/types';

export interface LayerRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const PX = /^(-?[\d.]+)px$/;
const PCT = /^(-?[\d.]+)%$/;
const CALC_FROM_END = /^calc\(100% - ([\d.]+)px\)$/;
const TOKENS = /calc\([^)]*\)|\S+/g;
const KEYWORD: Readonly<Record<string, string>> = { left: '0%', top: '0%', center: '50%', right: '100%', bottom: '100%' };

/** A position length on an axis whose free space (box minus layer) is `free`. */
function offsetOf(value: string, free: number): number {
  const v = KEYWORD[value] ?? value;
  if (v === '0') return 0;
  const px = PX.exec(v);
  if (px) return Number(px[1]);
  const pct = PCT.exec(v);
  if (pct) return (free * Number(pct[1])) / 100;
  const calc = CALC_FROM_END.exec(v);
  if (calc) return free - Number(calc[1]);
  throw new Error(`Unsupported background position "${value}"`);
}

/** A size length on an axis `box` long; `auto` (absent) is the whole box. */
function extentOf(value: string | undefined, box: number): number {
  if (value === undefined || value === 'auto') return box;
  const px = PX.exec(value);
  if (px) return Number(px[1]);
  const pct = PCT.exec(value);
  if (pct) return (box * Number(pct[1])) / 100;
  throw new Error(`Unsupported background size "${value}"`);
}

/** Where a layer is drawn in a `boxW` × `boxH` box. A layer without position or size fills the box. */
export function placeLayer(layer: { readonly position?: string; readonly size?: string }, boxW: number, boxH: number): LayerRect {
  const [sw, sh] = layer.size === undefined ? [] : layer.size.split(/\s+/);
  const w = extentOf(sw, boxW);
  const h = extentOf(sh ?? sw, boxH);
  const parts = layer.position?.match(TOKENS) ?? [];
  if (parts.length === 4) {
    // `left 0 bottom 26px`: an offset from the named edge.
    const [kx, ox, ky, oy] = parts;
    const fromX = offsetOf(ox, boxW - w);
    const fromY = offsetOf(oy, boxH - h);
    return { x: kx === 'right' ? boxW - w - fromX : fromX, y: ky === 'bottom' ? boxH - h - fromY : fromY, w, h };
  }
  const [px = '0', py = '50%'] = parts;
  return { x: offsetOf(px, boxW - w), y: parts.length === 0 ? 0 : offsetOf(py, boxH - h), w, h };
}

export interface GradientLine {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly length: number;
  /** Unit vector of the line, from start to end. */
  readonly dx: number;
  readonly dy: number;
}

/** The gradient line of `angle` (CSS degrees: 180 is top to bottom, 90 left to right) over `w` × `h`. */
export function gradientLine(angle: number, w: number, h: number): GradientLine {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const length = Math.abs(w * dx) + Math.abs(h * dy);
  const cx = w / 2;
  const cy = h / 2;
  return { x1: cx - (dx * length) / 2, y1: cy - (dy * length) / 2, x2: cx + (dx * length) / 2, y2: cy + (dy * length) / 2, length, dx, dy };
}

export interface ResolvedStop {
  readonly colour: string;
  /** Distance along the gradient line in pt. */
  readonly at: number;
}

/** A stop position in pt along a line `length` long. */
function stopAt(value: string, length: number): number {
  if (value === '0') return 0;
  const px = PX.exec(value);
  if (px) return Number(px[1]);
  const pct = PCT.exec(value);
  if (pct) return (length * Number(pct[1])) / 100;
  const calc = CALC_FROM_END.exec(value);
  if (calc) return length - Number(calc[1]);
  throw new Error(`Unsupported colour stop position "${value}"`);
}

export function resolveStops(stops: readonly GradientStop[], length: number): ResolvedStop[] {
  const raw: { colour: string; at: number | undefined }[] = [];
  for (const stop of stops) {
    if (stop.positions.length === 0) raw.push({ colour: stop.colour, at: undefined });
    for (const p of stop.positions) raw.push({ colour: stop.colour, at: stopAt(p, length) });
  }
  if (raw.length === 0) return [];
  if (raw[0].at === undefined) raw[0].at = 0;
  const last = raw[raw.length - 1];
  if (last.at === undefined) last.at = length;
  let max = -Infinity;
  for (const stop of raw) {
    if (stop.at !== undefined) {
      stop.at = Math.max(stop.at, max);
      max = stop.at;
    }
  }
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].at !== undefined) continue;
    let j = i;
    while (raw[j].at === undefined) j++;
    const from = raw[i - 1].at as number;
    const to = raw[j].at as number;
    for (let k = i; k < j; k++) raw[k].at = from + ((to - from) * (k - i + 1)) / (j - i + 1);
  }
  return raw.map((s) => ({ colour: s.colour, at: s.at as number }));
}

export type Rgba = readonly [r: number, g: number, b: number, a: number];

/** `#rgb`, `#rrggbb`, `rgb(...)`, `rgba(...)` or `transparent`. */
export function parseColour(colour: string): Rgba {
  const c = colour.trim();
  if (c === 'transparent') return [0, 0, 0, 0];
  if (c.startsWith('#')) {
    const hex = c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
  }
  const m = /^rgba?\(([^)]*)\)$/.exec(c);
  if (!m) throw new Error(`Unsupported colour "${colour}"`);
  const [r, g, b, a = 1] = m[1].split(',').map((v) => Number(v.trim()));
  return [r, g, b, a];
}

export interface SvgStop {
  /** 0 to 1 along the line. */
  readonly offset: number;
  /** `rgb(r,g,b)`. */
  readonly colour: string;
  readonly opacity: number;
}

const STEPS = 8;
const rgb = (c: Rgba): string => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

/** SVG stops (offsets as fractions of `length`) that blend as the CSS gradient does. */
export function premultipliedStops(stops: readonly ResolvedStop[], length: number): SvgStop[] {
  const out: SvgStop[] = [];
  const frac = (at: number): number => (length === 0 ? 0 : at / length);
  const push = (at: number, c: Rgba): void => {
    out.push({ offset: frac(at), colour: rgb(c), opacity: c[3] });
  };
  if (stops.length === 1) {
    push(stops[0].at, parseColour(stops[0].colour));
    return out;
  }
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = parseColour(stops[i].colour);
    const b = parseColour(stops[i + 1].colour);
    const from = stops[i].at;
    const to = stops[i + 1].at;
    const ea: Rgba = a[3] === 0 ? [b[0], b[1], b[2], 0] : a;
    const eb: Rgba = b[3] === 0 ? [a[0], a[1], a[2], 0] : b;
    push(from, ea);
    if (ea[3] !== eb[3] && ea[3] > 0 && eb[3] > 0 && (ea[0] !== eb[0] || ea[1] !== eb[1] || ea[2] !== eb[2])) {
      for (let k = 1; k < STEPS; k++) {
        const t = k / STEPS;
        const alpha = ea[3] + (eb[3] - ea[3]) * t;
        const ch = (n: 0 | 1 | 2): number => (ea[n] * ea[3] + (eb[n] * eb[3] - ea[n] * ea[3]) * t) / alpha;
        push(from + (to - from) * t, [ch(0), ch(1), ch(2), alpha]);
      }
    }
    push(to, eb);
  }
  return out;
}
