// Spiders: a TypeScript port of `KINDS` and `spider()` in design/spooky.js (lines 58 to 91).
// The colours are the Prototype's own art (Vector_Art, Requirement 7.6), kept here with the geometry they belong to.
import { f, rad, type Point, type RadialGradientArt, type SvgCircle, type SvgEllipse } from './num';

export type SpiderKind = 'widow' | 'orb' | 'cellar' | 'hatch';

interface KindSpec {
  body: string;
  hi: string;
  dark: string;
  /** Abdomen radii `[rx, ry]`. */
  ab: readonly [number, number];
  /** Cephalothorax radius. */
  ct: number;
  /** Length of each of the four legs on a side, front to back. */
  leg: readonly [number, number, number, number];
  /** Leg stroke width. */
  lw: number;
  legc?: string;
  band?: string;
  mark?: 'hourglass' | 'cross';
  eye: string;
}

/** `KINDS` of `spooky.js`. */
export const SPIDER_KINDS: Readonly<Record<SpiderKind, KindSpec>> = {
  widow: { body: '#0c0a09', hi: '#57504b', dark: '#000', ab: [8, 10.5], ct: 4.6, leg: [24, 21, 18, 23], lw: 1.5, mark: 'hourglass', eye: '#e0705a' },
  orb: { body: '#4a2c14', hi: '#c08a52', dark: '#1e1108', ab: [9, 11.5], ct: 4.8, leg: [19, 16, 14, 18], lw: 2.1, legc: '#2a1809', band: '#c59a5c', mark: 'cross', eye: '#0a0605' },
  cellar: { body: '#9a907e', hi: '#ded5c3', dark: '#5d5548', ab: [2.6, 5], ct: 2.4, leg: [38, 35, 30, 34], lw: 0.75, legc: '#8a806f', eye: '#2a2520' },
  hatch: { body: '#0c0a09', hi: '#3a3531', dark: '#000', ab: [2, 2.6], ct: 1.4, leg: [6.5, 5.5, 5, 6], lw: 0.7, eye: '#0c0a09' },
};

/** Which way each leg points, and how far it bends at the knee (`A`, `B`). */
const LEG_ANGLES = [-62, -24, 18, 56] as const;
const KNEE_BENDS = [-34, -14, 16, 36] as const;
const HOURGLASS_FILL = '#c22a1e';
const CROSS_FILL = '#efe2c4';
const CROSS_OPACITY = 0.85;
const SHEEN_FILL = '#fff';
const SHEEN_OPACITY = 0.16;

export interface SpiderLeg {
  /** A leg of the left side, drawn inside `scale(-1 1)`. */
  mirrored: boolean;
  /** `.leg.a` or `.leg.b`: which half of the stride the leg steps in. */
  gait: 'a' | 'b';
  /** `transform-origin` in px from the top left of the leg's own box: the hip. */
  origin: Point;
  /** Hip, knee, foot. */
  d: string;
  /** The three points of `d`, as written there: the leg steps by turning about the hip. */
  joints: readonly [hip: Point, knee: Point, foot: Point];
  stroke: string;
  strokeWidth: number;
  /** The orb weaver's pale bands, drawn as a dashed stroke over the leg. */
  band?: { stroke: string; strokeWidth: number; dashArray: string };
}

export type SpiderMarkShape = ({ type: 'ellipse' } & SvgEllipse) | ({ type: 'circle' } & SvgCircle);

export type SpiderMark =
  | { kind: 'hourglass'; d: string; fill: string }
  | { kind: 'cross'; fill: string; opacity: number; shapes: SpiderMarkShape[] };

/** A spider drawn head up, centred on 0,0, one unit to a pixel, in the order `spider()` draws it. */
export interface SpiderArt {
  kind: SpiderKind;
  /** `-vb -vb 2vb 2vb`. */
  viewBox: string;
  /** Width and height in px (`vb × 2 × zoom`, one decimal). */
  size: number;
  /** The body gradient that fills the abdomen and the head. */
  gradient: RadialGradientArt;
  legs: SpiderLeg[];
  abdomen: SvgEllipse;
  mark: SpiderMark | undefined;
  sheen: SvgEllipse & { fill: string; opacity: number };
  head: SvgCircle;
  fangs: { d: string; stroke: string; strokeWidth: number };
  eyes: readonly [SvgCircle & { fill: string }, SvgCircle & { fill: string }];
}

/**
 * `spider(kind, zoom)`. The Prototype names the gradient `sp1`, `sp2`, ... from a counter; here the caller passes
 * the id (unique per document where several spiders share one, as on web).
 */
export function spider(kind: SpiderKind, zoom = 1, id = 'sp'): SpiderArt {
  const K = SPIDER_KINDS[kind];
  const [arx, ary] = K.ab;
  const ct = K.ct;
  const abY = ary * 0.5;
  const cy = -(ary * 0.5 + ct * 0.25);
  const legColour = K.legc || K.body;
  const legs: SpiderLeg[] = [];
  for (const side of [1, -1]) {
    LEG_ANGLES.forEach((a, i) => {
      const L = K.leg[i];
      const bx = ct * 0.55;
      const by = cy + (i - 1.5) * ct * 0.42;
      const kx = bx + Math.cos(rad(a)) * L * 0.44;
      const ky = by + Math.sin(rad(a)) * L * 0.44;
      const fx = kx + Math.cos(rad(a + KNEE_BENDS[i])) * L * 0.56;
      const fy = ky + Math.sin(rad(a + KNEE_BENDS[i])) * L * 0.56;
      const d = `M${f(bx)} ${f(by)}L${f(kx)} ${f(ky)}L${f(fx)} ${f(fy)}`;
      legs.push({
        mirrored: side < 0,
        gait: (i + (side > 0 ? 0 : 1)) % 2 ? 'b' : 'a',
        origin: [f(bx - Math.min(bx, kx, fx)), f(by - Math.min(by, ky, fy))],
        d,
        joints: [
          [f(bx), f(by)],
          [f(kx), f(ky)],
          [f(fx), f(fy)],
        ],
        stroke: legColour,
        strokeWidth: K.lw,
        band: K.band ? { stroke: K.band, strokeWidth: K.lw, dashArray: `${f(K.lw * 1.5)} ${f(K.lw * 2.6)}` } : undefined,
      });
    });
  }
  let mark: SpiderMark | undefined;
  if (K.mark === 'hourglass') {
    mark = {
      kind: 'hourglass',
      d: `M0 ${f(abY - 4.2)}l-2.7 3.4 2.7 1.2 2.7-1.2zM0 ${f(abY + 1.4)}l-2.7 1.2 2.7 3.8 2.7-3.8z`,
      fill: HOURGLASS_FILL,
    };
  }
  if (K.mark === 'cross') {
    mark = {
      kind: 'cross',
      fill: CROSS_FILL,
      opacity: CROSS_OPACITY,
      shapes: [
        { type: 'ellipse', cx: 0, cy: f(abY - ary * 0.42), rx: 1.5, ry: 2.7 },
        { type: 'circle', cx: 0, cy: f(abY + 0.5), r: 1.5 },
        { type: 'ellipse', cx: -3.3, cy: f(abY - 1.4), rx: 2.3, ry: 1.2 },
        { type: 'ellipse', cx: 3.3, cy: f(abY - 1.4), rx: 2.3, ry: 1.2 },
        { type: 'circle', cx: 0, cy: f(abY + ary * 0.5), r: 1 },
      ],
    };
  }
  const vb = Math.max(...K.leg) + arx + 4;
  const eyeY = f(cy - ct * 0.5);
  const eyeR = f(Math.max(0.35, ct * 0.13));
  return {
    kind,
    viewBox: `${-vb} ${-vb} ${vb * 2} ${vb * 2}`,
    size: f(vb * 2 * zoom),
    gradient: {
      id,
      cx: '36%',
      cy: '28%',
      r: '78%',
      stops: [
        { offset: 0, color: K.hi },
        { offset: 0.45, color: K.body },
        { offset: 1, color: K.dark },
      ],
    },
    legs,
    abdomen: { cx: 0, cy: f(abY), rx: arx, ry: ary },
    mark,
    sheen: { cx: f(-arx * 0.34), cy: f(abY - ary * 0.4), rx: f(arx * 0.22), ry: f(ary * 0.3), fill: SHEEN_FILL, opacity: SHEEN_OPACITY },
    head: { cx: 0, cy: f(cy), r: ct },
    fangs: {
      d: `M${f(-ct * 0.35)} ${f(cy - ct * 0.8)}l-.9 ${f(-ct * 0.6)}M${f(ct * 0.35)} ${f(cy - ct * 0.8)}l.9 ${f(-ct * 0.6)}`,
      stroke: legColour,
      strokeWidth: f(K.lw * 0.8),
    },
    eyes: [
      { cx: f(-ct * 0.3), cy: eyeY, r: eyeR, fill: K.eye },
      { cx: f(ct * 0.3), cy: eyeY, r: eyeR, fill: K.eye },
    ],
  };
}
