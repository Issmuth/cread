/**
 * CSS geometry the cards draw with SVG or plain views, resolved as a browser does. Pure: no React.
 *
 * - `cornerRadii`: `border-radius` percentages, horizontal / vertical, with the CSS overlap rule (all
 *   radii scaled by the smallest `side / sum` below 1).
 * - `roundRectPath`: an SVG path of a box with elliptical corners.
 * - `radialGeometry`: centre, radii and stops of a `radial-gradient` layer on a w × h box, for
 *   react-native-svg's `<RadialGradient>` in user space.
 * - `ruledLineTops`: where `repeating-linear-gradient(transparent 0 27px, ink 27px 28px)` draws its lines.
 */
import type { GradientStop, RadialLayer } from '@/theme/types';

export interface Corner {
  readonly x: number;
  readonly y: number;
}

export interface Corners {
  readonly tl: Corner;
  readonly tr: Corner;
  readonly br: Corner;
  readonly bl: Corner;
}

/** Percentages in CSS order: top-left, top-right, bottom-right, bottom-left. */
export type RadiusPercents = readonly [number, number, number, number];

export function cornerRadii(w: number, h: number, horizontal: RadiusPercents, vertical: RadiusPercents): Corners {
  const hx = horizontal.map((p) => (p / 100) * w);
  const vy = vertical.map((p) => (p / 100) * h);
  const sums: [number, number][] = [
    [w, hx[0] + hx[1]],
    [w, hx[3] + hx[2]],
    [h, vy[0] + vy[3]],
    [h, vy[1] + vy[2]],
  ];
  const f = Math.min(1, ...sums.map(([side, sum]) => (sum > 0 ? side / sum : 1)));
  const c = (i: number): Corner => ({ x: hx[i] * f, y: vy[i] * f });
  return { tl: c(0), tr: c(1), br: c(2), bl: c(3) };
}

const n = (v: number): string => String(Math.round(v * 1000) / 1000);

export function roundRectPath(w: number, h: number, { tl, tr, br, bl }: Corners): string {
  return [
    `M${n(tl.x)} 0`,
    `H${n(w - tr.x)}`,
    `A${n(tr.x)} ${n(tr.y)} 0 0 1 ${n(w)} ${n(tr.y)}`,
    `V${n(h - br.y)}`,
    `A${n(br.x)} ${n(br.y)} 0 0 1 ${n(w - br.x)} ${n(h)}`,
    `H${n(bl.x)}`,
    `A${n(bl.x)} ${n(bl.y)} 0 0 1 0 ${n(h - bl.y)}`,
    `V${n(tl.y)}`,
    `A${n(tl.x)} ${n(tl.y)} 0 0 1 ${n(tl.x)} 0`,
    'Z',
  ].join(' ');
}

export interface SvgStop {
  readonly offset: number;
  readonly colour: string;
  readonly opacity: number;
}

export interface RadialGeometry {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly stops: readonly SvgStop[];
}

/** A CSS length (`'50%'`, `'27px'`, `'0'`) in pt against a reference length. */
export function cssLength(value: string, reference: number): number {
  const v = value.trim();
  if (v.endsWith('%')) return (parseFloat(v) / 100) * reference;
  return parseFloat(v);
}

function ellipseRadii(layer: RadialLayer, w: number, h: number, cx: number, cy: number): [number, number] {
  const sideX = [cx, w - cx];
  const sideY = [cy, h - cy];
  // explicit radii: `130% 100%` (an ellipse, against the box's width and height) or `20px` (a circle)
  const lengths = layer.extent?.trim().split(/\s+/) ?? [];
  if (lengths.length > 0 && lengths.every((v) => /^-?[\d.]+(px|%)?$/.test(v))) {
    const rx = cssLength(lengths[0], w);
    return [rx, lengths.length > 1 ? cssLength(lengths[1], h) : rx];
  }
  if (layer.extent === 'closest-side') {
    if (layer.shape === 'circle') {
      const r = Math.min(...sideX, ...sideY);
      return [r, r];
    }
    return [Math.min(...sideX), Math.min(...sideY)];
  }
  // farthest-corner, the default
  const fx = Math.max(...sideX);
  const fy = Math.max(...sideY);
  if (layer.shape === 'circle') {
    const r = Math.hypot(fx, fy);
    return [r, r];
  }
  return [fx * Math.SQRT2, fy * Math.SQRT2];
}

/**
 * Stop positions as fractions of the gradient ray (the x radius), with CSS's fix-ups: a missing first
 * or last position is 0 or 100 %, missing ones between are spread evenly, and a position below an
 * earlier one is raised to it. `transparent` takes its neighbour's colour at zero opacity, as CSS's
 * premultiplied interpolation looks.
 */
const RGBA = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/;

/**
 * An SVG stop's colour and opacity: an `rgba()` colour's alpha moves into the stop opacity, since
 * react-native-svg on Android drops the alpha of a `stopColor` (a 13 % glow painted fully opaque).
 */
export function splitAlpha(colour: string, opacity: number): { colour: string; opacity: number } {
  const m = RGBA.exec(colour.trim());
  if (m === null) return { colour, opacity };
  return { colour: `rgb(${m[1]},${m[2]},${m[3]})`, opacity: opacity * Number(m[4]) };
}

export function gradientStops(stops: readonly GradientStop[], ray: number): SvgStop[] {
  const flat: { colour: string; at: number | null }[] = [];
  for (const stop of stops) {
    if (stop.positions.length === 0) flat.push({ colour: stop.colour, at: null });
    for (const p of stop.positions) {
      const at = p.trim().endsWith('%') ? parseFloat(p) / 100 : cssLength(p, ray) / ray;
      flat.push({ colour: stop.colour, at });
    }
  }
  if (flat.length === 0) return [];
  if (flat[0].at === null) flat[0].at = 0;
  if (flat[flat.length - 1].at === null) flat[flat.length - 1].at = 1;
  let max = 0;
  for (let i = 0; i < flat.length; i++) {
    const at = flat[i].at;
    if (at === null) {
      let j = i;
      while (flat[j].at === null) j++;
      const from = flat[i - 1].at as number;
      const to = Math.max(from, flat[j].at as number);
      for (let k = i; k < j; k++) flat[k].at = from + ((to - from) * (k - i + 1)) / (j - i + 1);
      i = j - 1;
      continue;
    }
    max = Math.max(max, at);
    flat[i].at = max;
  }
  return flat.map((s, i) => {
    if (s.colour !== 'transparent') return { offset: s.at as number, ...splitAlpha(s.colour, 1) };
    const near = flat[i - 1]?.colour !== 'transparent' && i > 0 ? flat[i - 1] : flat[i + 1];
    return { offset: s.at as number, ...splitAlpha(near?.colour ?? s.colour, 0) };
  });
}

export function radialGeometry(layer: RadialLayer, w: number, h: number): RadialGeometry {
  const [atX, atY = '50%'] = layer.at.split(/\s+/);
  const cx = cssLength(atX, w);
  const cy = cssLength(atY, h);
  const [rx, ry] = ellipseRadii(layer, w, h, cx, cy);
  return { cx, cy, rx, ry, stops: gradientStops(layer.stops, rx) };
}

/**
 * The first sector of `conic-gradient(a calc(p*1%), b 0)` on a circle: from 12 o'clock clockwise
 * through `pct` % of the turn. `null` for nothing to draw; a full turn is two half arcs.
 */
export function conicSectorPath(cx: number, cy: number, r: number, pct: number): string | null {
  const p = Math.min(100, Math.max(0, pct));
  if (p === 0) return null;
  if (p === 100) return `M${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 1 1 ${n(cx)} ${n(cy + r)} A${n(r)} ${n(r)} 0 1 1 ${n(cx)} ${n(cy - r)} Z`;
  const a = (p / 100) * 2 * Math.PI;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  return `M${n(cx)} ${n(cy)} L${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 ${p > 50 ? 1 : 0} 1 ${n(x)} ${n(y)} Z`;
}

/** Tops of the 1 pt lines of a ruled area `height` tall, one per `row` (28 pt) at `row - 1`. */
export function ruledLineTops(height: number, row: number): number[] {
  const tops: number[] = [];
  for (let top = row - 1; top < height; top += row) tops.push(top);
  return tops;
}
