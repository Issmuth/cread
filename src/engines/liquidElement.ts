/**
 * One Liquid_Element of the Liquid_Renderer (Requirement 70): the WEB part of `liquid.js`
 * (`mountButton`, `mountBar`, `mountCandle`, `bloodUniforms`, `paint` and the body of `loop`,
 * lines 296 to 448) with the browser taken out, so the frame callback can run it on the UI thread
 * and Jest can run it directly.
 *
 * The phone rules of the Prototype (`LITE`) apply on every device the app runs on: at most one
 * frame each 30 ms, bars and candles at most every 50 ms, a new measure every 3 s, a picture scale
 * of min(2, max(1.5, device pixel ratio)), and the quality steps down when the smoothed frame time
 * stays above 44 ms (70.8, 70.9, 70.10).
 *
 * Every function is a `'worklet'` and all state lives in plain objects (69.10). No React, React
 * Native, Skia or DOM import.
 */
import { BLOOD_COLOURS, type LiquidShaderName } from './liquidShaders';
import { motionStep } from './spookyMotion';
import {
    BLOOD,
    LUMPS,
    RUNS,
    atRest,
    createBloodSim,
    createRand,
    hurry,
    makeDrip,
    makeWax,
    nextRandom,
    reach,
    restDrips,
    stepDrip,
    stepDrops,
    stepWax,
    subSteps,
    wakeDrips,
    type BloodSimState,
    type RngState,
    type WaxSimState,
} from './liquidSim';

// ----------------------------------------------------------------- the phone rules

/** A phone takes every other frame: at most one picture each 30 ms (70.8). */
export const LIQUID_FRAME_MS = 30;
/** Bars and candles redraw at most every 50 ms on a phone (70.8). */
export const LIQUID_EVERY_MS = 50;
/** Each element is measured again at most every 3 s (70.10). */
export const LIQUID_MEASURE_MS = 3000;
/** The smoothed frame time above which a frame counts as slow on a phone (70.9). */
export const LIQUID_SLOW_MS = 44;
/** More than this many slow drawn frames in a row lower the quality (70.9). */
export const LIQUID_SLOW_FRAMES = 40;
/** The IntersectionObserver's `rootMargin`: the visible area plus 60 pt (70.5). */
export const LIQUID_MARGIN = 60;
/** At most 6 drips and 6 drops per element reach the shader (70.12). */
export const LIQUID_MAX_RUNS = 6;

/** The picture scale on a phone: min(2, max(1.5, device pixel ratio)) (70.8). */
export function liquidScale(pixelRatio: number): number {
  'worklet';
  return Math.min(2, Math.max(1.5, pixelRatio || 1));
}

// ----------------------------------------------------------------- elements

/**
 * - `button` a `.btn-coal`; `small` a `.btn-sm.coal`;
 * - `bar` a `.bar` (the fill fills the track); `groove` a `.groove` (the fill sits 3 pt inside);
 * - `candle` a `.candle` with its `.wax`.
 */
export type LiquidKind = 'button' | 'small' | 'bar' | 'groove' | 'candle';
export type BloodItemKind = Exclude<LiquidKind, 'candle'>;

/** Left, top, right and bottom room the picture takes round the element, in pt. */
export type LiquidPad = readonly [number, number, number, number];

/** The seeds of `mountButton`, `mountBar` and `mountCandle`: `index` counts the element's kind in document order. */
export function liquidSeed(kind: LiquidKind, index: number): number {
  'worklet';
  if (kind === 'button' || kind === 'small') return 300 + index * 17;
  if (kind === 'bar' || kind === 'groove') return 900 + index * 31;
  return 50 + index * 13;
}

/** The room each picture takes round its element. */
export function liquidPad(kind: LiquidKind): LiquidPad {
  'worklet';
  if (kind === 'button') return [8, 5, 8, BLOOD.button.fall + 26];
  if (kind === 'small') return [8, 5, 8, BLOOD.small.fall + 26];
  if (kind === 'bar' || kind === 'groove') return [4, 3, 4, BLOOD.bar.fall + 20];
  return [18, 18, 18, 10];
}

export function liquidShader(kind: LiquidKind): LiquidShaderName {
  'worklet';
  return kind === 'candle' ? 'wax' : 'blood';
}

/** What the frame loop keeps of every element. Times are frame timestamps in ms; -1 is "never". */
interface ItemBase {
  /** Seconds of the element's own clock, for `uTime`. */
  time: number;
  pad: LiquidPad;
  /** The picture's size in layout pt. */
  w: number;
  h: number;
  /** When it was last measured, and the layout revision it was measured at. */
  sized: number;
  rev: number;
  /** When it was last drawn, at what quality, and whether it was a still picture then. */
  drawn: number;
  q: number;
  settled: boolean;
  /** The last frame it took (the 30 ms gate). */
  last: number;
  /** The least time between pictures, ms; 0 = every frame it takes. */
  every: number;
}

export interface BloodItem extends ItemBase {
  kind: BloodItemKind;
  sim: BloodSimState;
  /** The face (a button) or the column (a bar): its width and height. */
  bw: number;
  bh: number;
  /** A button's corner radius. */
  rad: number;
  /** A button's drips: where each sits along the face, 0 to 1 (0 = not yet chosen). */
  fx: number[];
  /** A bar's drips: where each sits along the column (0 = at its end). */
  at: number[];
  /** A bar's tube: inset, width and height. */
  inset: number;
  tw: number;
  th: number;
  /** How far the column has run in, 0 to 1. */
  frac: number;
}

export interface CandleItem extends ItemBase {
  kind: 'candle';
  R: RngState;
  wax: WaxSimState | null;
  /** The wax in picture pt: x, y, w, h. */
  body: [number, number, number, number];
  rested: boolean;
}

export type LiquidItem = BloodItem | CandleItem;

/** What the element's layout gives the loop: `offsetWidth` / `offsetHeight` and their kin. */
export interface LiquidLayout {
  width: number;
  height: number;
  /** A candle's `.wax` height; the element's height when not given. */
  wax: number;
  /** A button's corner radius (`getComputedStyle(el).borderRadius`); 16 when 0. */
  radius: number;
  /** Goes up on every layout change, so the loop measures again (70.10). */
  rev: number;
}

function baseItem(pad: LiquidPad, time: number, every: number): ItemBase {
  'worklet';
  return { time, pad, w: 0, h: 0, sized: -1, rev: -1, drawn: -1, q: 0, settled: false, last: -1, every };
}

/**
 * `mountButton`, `mountBar` or `mountCandle` with the element's seed, drawing from the generator
 * in the Prototype's order. A button's drips come at its first measure, a candle's wax too.
 */
export function createLiquidItem(kind: LiquidKind, index: number): LiquidItem {
  'worklet';
  const seed = liquidSeed(kind, index);
  const pad = liquidPad(kind);
  if (kind === 'candle') {
    const R = createRand(seed);
    const time = nextRandom(R) * 50;
    return { ...baseItem(pad, time, LIQUID_EVERY_MS), kind, R, wax: null, body: [0, 0, 0, 0], rested: false };
  }
  if (kind === 'button' || kind === 'small') {
    const sim = createBloodSim(seed, kind === 'small' ? BLOOD.small : BLOOD.button);
    const time = nextRandom(sim.R) * 50;
    return { ...baseItem(pad, time, 0), kind, sim, bw: 0, bh: 0, rad: 16, fx: [], at: [], inset: 0, tw: 0, th: 0, frac: 0 };
  }
  // a bar: one drip, then its clock, then with probability 0.32 a second drip part-way along (70.2)
  const cfg = BLOOD.bar;
  const sim = createBloodSim(seed, cfg);
  sim.drips.push(makeDrip(sim.R, cfg, 0));
  const time = nextRandom(sim.R) * 50;
  const at = [0];
  if (nextRandom(sim.R) < 0.32) {
    sim.drips.push(makeDrip(sim.R, cfg, 0));
    at.push(0.2 + nextRandom(sim.R) * 0.55);
  }
  const inset = kind === 'groove' ? 3 : 0;
  return { ...baseItem(pad, time, LIQUID_EVERY_MS), kind, sim, bw: 0, bh: 0, rad: 0, fx: [], at, inset, tw: 0, th: 0, frac: 0 };
}

/** `it.measure()`: false while the element has no size yet. */
export function measureItem(it: LiquidItem, L: LiquidLayout): boolean {
  'worklet';
  const w = L.width;
  const h = L.height;
  const [pl, pt, pr, pb] = it.pad;
  if (it.kind === 'candle') {
    const wh = L.wax;
    if (!w || !wh) return false;
    it.w = w + pl + pr;
    it.h = h + pt + pb;
    it.body = [pl, pt + h - wh, w, wh];
    if (!it.wax || Math.abs(it.wax.h - wh) > 1) it.wax = makeWax(it.R, w, wh);
    return true;
  }
  if (!w) return false;
  it.w = w + pl + pr;
  it.h = h + pt + pb;
  if (it.kind === 'bar' || it.kind === 'groove') {
    it.tw = w - it.inset * 2;
    it.th = h - it.inset * 2;
    return true;
  }
  // a button: 3 to 4 drips (1 to 2 on a small one), spread along the face inside its corners (70.2)
  const sim = it.sim;
  it.bw = w;
  it.bh = h;
  it.rad = L.radius || 16;
  if (!sim.drips.length) {
    const n = it.kind === 'small' ? 1 + Math.floor(nextRandom(sim.R) * 2) : 3 + Math.floor(nextRandom(sim.R) * 2);
    for (let k = 0; k < n; k++) sim.drips.push(makeDrip(sim.R, sim.cfg, 0));
  }
  const n = sim.drips.length;
  for (let k = 0; k < n; k++) {
    it.fx[k] = it.fx[k] || (k + 0.2 + nextRandom(sim.R) * 0.6) / n;
    sim.drips[k].x = pl + it.rad * 0.7 + it.fx[k] * (w - it.rad * 1.4);
  }
  return true;
}

/** A bar's `it.step`: the column eases toward its target, its drips follow it, and run only once it is long enough (70.3). */
export function stepBar(it: BloodItem, dt: number, target: number): void {
  'worklet';
  const to = Math.max(0, Math.min(1, target));
  it.frac += (to - it.frac) * Math.min(1, dt * 1.5);
  if (Math.abs(to - it.frac) < 0.002) it.frac = to;
  it.bw = Math.max(0, it.tw * it.frac);
  const sim = it.sim;
  for (let k = 0; k < sim.drips.length; k++) {
    const a = it.at[k] || 0;
    sim.drips[k].x = it.pad[0] + it.inset + (a ? it.bw * a : Math.max(2.5, it.bw - 6.5));
  }
  if (it.bw > it.th * 1.2) for (const d of sim.drips) stepDrip(d, sim.R, dt, sim.drops);
  stepDrops(sim.drops, dt);
}

/** One sub-step of `it.step`: a candle's wax, a bar's column, or a button's runs and drops. */
function stepItem(it: LiquidItem, dt: number, target: number): void {
  'worklet';
  if (it.kind === 'candle') {
    if (it.wax) stepWax(it.wax, dt);
  } else if (it.kind === 'bar' || it.kind === 'groove') stepBar(it, dt, target);
  else {
    for (const d of it.sim.drips) stepDrip(d, it.sim.R, dt, it.sim.drops);
    stepDrops(it.sim.drops, dt);
  }
}

/** `it.still()`: a button with no run on its way is a still picture. Bars flow and candles flicker. */
export function isStill(it: LiquidItem): boolean {
  'worklet';
  if (it.kind === 'button' || it.kind === 'small') return atRest(it.sim);
  return false;
}

/** The press on a Liquid_Element: every run sets off at once (69.8). */
export function hurryItem(it: LiquidItem): void {
  'worklet';
  if (it.kind !== 'candle') hurry(it.sim.drips, it.sim.R);
}

export interface LiquidFrameInput {
  /** The frame's timestamp, ms. */
  now: number;
  /** The Motion_Policy (71.5). */
  calm: boolean;
  /** A bar's target width, 0 to 1. */
  target: number;
  /** The drawing quality now (70.9). */
  quality: number;
  layout: LiquidLayout;
}

export interface LiquidFrameResult {
  /** Draw a new picture now. */
  draw: boolean;
  /** Ms since the element's previous frame, for the quality measure. */
  gap: number;
}

const SKIP: LiquidFrameResult = { draw: false, gap: 0 };

/**
 * The body of `loop()` for one element on view: the 30 ms gate, the measure every 3 s or after a
 * layout change, the rest pose under the Motion_Policy or the sub-steps, and the decision to draw.
 * A still picture is kept until something moves (70.6); bars and candles wait 50 ms between
 * pictures; under the Motion_Policy the element is drawn once in its rest pose (71.5).
 */
export function runFrame(it: LiquidItem, input: LiquidFrameInput): LiquidFrameResult {
  'worklet';
  const { now, calm, target, quality, layout } = input;
  // at most one picture per step of the shared motion clock (about every 33 ms), on the step's first
  // frame, so every Liquid_Element and looping effect changes on the same frames
  if (it.last >= 0 && motionStep(now) === motionStep(it.last)) return SKIP;
  const gap = it.last >= 0 ? now - it.last : 0;
  it.last = now;
  const dt = Math.min(0.3, gap / 1000 || 0);

  if (it.sized < 0 || now - it.sized > LIQUID_MEASURE_MS || layout.rev !== it.rev) {
    if (!measureItem(it, layout)) return SKIP;
    it.sized = now;
    it.rev = layout.rev;
    it.drawn = -1;
  }

  const blood = it.kind !== 'candle';
  if (calm) {
    const rested = blood ? it.sim.rested : it.rested;
    // still in its rest pose: draw again only if a measure has cleared the picture
    if (rested && it.drawn >= 0) return { draw: false, gap };
    if (!rested) {
      if (blood) {
        it.sim.rested = true;
        restDrips(it.sim.drips, it.sim.R);
        if (it.kind === 'bar' || it.kind === 'groove') {
          it.frac = Math.max(0, Math.min(1, target));
          stepBar(it, 0, target);
        }
      } else it.rested = true;
    }
  } else {
    if (blood) {
      it.sim.rested = false;
      wakeDrips(it.sim.drips);
    } else it.rested = false;
    it.time += dt;
    const { n, h } = subSteps(dt);
    for (let k = 0; k < n; k++) stepItem(it, h, target);
  }

  const st = isStill(it);
  const recent = it.every > 0 && now - it.drawn < it.every - 4;
  if (!calm && it.drawn >= 0 && it.q === quality && (st ? it.settled : recent)) return { draw: false, gap };
  it.drawn = now;
  it.q = quality;
  it.settled = st;
  return { draw: true, gap };
}

// ----------------------------------------------------------------- pictures

/** Uniform values as Skia's `uniforms` prop takes them: numbers and flat arrays. */
export type LiquidUniforms = Record<string, number | readonly number[]>;

export interface LiquidPicture {
  uniforms: LiquidUniforms;
  /** The picture's size and the shaded rows, in canvas units (pt of the canvas view). */
  width: number;
  height: number;
  rows: number;
}

/**
 * The canvas a picture is drawn in. A picture of `w` x `h` layout pt at `px` device px per pt is
 * W = round(w * px) by H = round(h * px) device px; the canvas view is that many device px, so its
 * size in pt is W / dpr by H / dpr and it is scaled by `dpr / px` back to layout size. `unit` is the
 * canvas's units per layout pt: the shader's `uScale`.
 */
export interface LiquidCanvasMetrics {
  width: number;
  height: number;
  unit: number;
  /** Device px per layout pt the picture is drawn at. */
  px: number;
}

export function canvasMetrics(w: number, h: number, scale: number, quality: number, pixelRatio: number): LiquidCanvasMetrics {
  'worklet';
  const px = scale * quality;
  const dpr = pixelRatio || 1;
  return { width: Math.round(w * px) / dpr, height: Math.round(h * px) / dpr, unit: px / dpr, px };
}

/** `paint`'s `Hs`: the device px rows shaded, from the top down to `rows` layout pt (70.7). */
export function shadedRows(rows: number, h: number, px: number): number {
  'worklet';
  const H = Math.round(h * px);
  return Math.max(1, Math.min(H, Math.ceil(rows * px)));
}

function fillBlood(it: BloodItem, body: readonly number[]): { D: number[]; Db: number[]; P: number[] } {
  'worklet';
  const y0 = body[1] + body[3] - 1.2;
  const D: number[] = [];
  const Db: number[] = [];
  const P: number[] = [];
  for (let k = 0; k < LIQUID_MAX_RUNS; k++) {
    const d = it.sim.drips[k];
    if (d) {
      D.push(d.x, d.len, Math.max(d.root, d.neck), d.neck);
      Db.push(d.len > 0 || d.bead > 0 ? Math.max(d.bead, 0.01) : 0);
    } else {
      D.push(0, 0, 0, 0);
      Db.push(0);
    }
    const p = it.sim.drops[k];
    if (p) P.push(p.x, y0 + p.y, p.r);
    else P.push(0, 0, 0);
  }
  return { D, Db, P };
}

/** `bloodUniforms()`. */
function bloodUniforms(
  it: BloodItem,
  unit: number,
  body: readonly number[],
  rad: number,
  bevel: number,
  top: readonly number[],
  bot: readonly number[],
  flow: number,
  shadow: number,
): LiquidUniforms {
  'worklet';
  const { D, Db, P } = fillBlood(it, body);
  return {
    uRes: [it.w, it.h],
    uScale: unit,
    uTime: it.time,
    uBody: body,
    uRad: rad,
    uBevel: bevel,
    uTop: top,
    uBot: bot,
    uFlow: flow,
    uShadow: shadow,
    uD: D,
    uDb: Db,
    uP: P,
  };
}

/** The candle's uniforms, with the flicker 0.9 + 0.1 sin(9.1 t) sin(5.3 t) (70.4). */
function waxUniforms(it: CandleItem, unit: number): LiquidUniforms {
  'worklet';
  const uR: number[] = [];
  const uRs: number[] = [];
  const uF: number[] = [];
  const wax = it.wax;
  for (let k = 0; k < RUNS; k++) {
    const r = wax ? wax.runs[k] : undefined;
    if (r) {
      uR.push(it.body[0] + r.x, r.len, r.neck, r.bead);
      uRs.push(r.heat, r.state === 'free' ? 0 : r.show, r.wf);
    } else {
      uR.push(0, 0, 0, 0);
      uRs.push(0, 0, 1);
    }
  }
  for (let k = 0; k < LUMPS; k++) uF.push(wax ? wax.foot[k] : 0);
  return {
    uRes: [it.w, it.h],
    uScale: unit,
    uTime: it.time,
    uBody: it.body,
    uFlick: 0.9 + 0.1 * Math.sin(it.time * 9.1) * Math.sin(it.time * 5.3),
    uPool: wax ? wax.pool : 0,
    uR,
    uRs,
    uF,
  };
}

/**
 * `it.draw()`: the uniforms and the rows to shade. A button shades down to `reach(foot, 15)`, a bar
 * down to `reach(foot, 2)` and shows nothing while its column is under 1 pt; a candle shades all of
 * its picture.
 */
export function drawItem(it: LiquidItem, scale: number, quality: number, pixelRatio: number): LiquidPicture {
  'worklet';
  const m = canvasMetrics(it.w, it.h, scale, quality, pixelRatio);
  const dpr = pixelRatio || 1;
  const rowsOf = (rows: number) => shadedRows(rows, it.h, m.px) / dpr;
  if (it.kind === 'candle') {
    return { uniforms: waxUniforms(it, m.unit), width: m.width, height: m.height, rows: rowsOf(it.h) };
  }
  const [pl, pt] = it.pad;
  if (it.kind === 'bar' || it.kind === 'groove') {
    const body = [pl + it.inset, pt + it.inset, Math.max(it.bw, 2), it.th];
    const c = BLOOD_COLOURS.bar;
    const uniforms = bloodUniforms(it, m.unit, body, Math.min(it.th / 2, it.bw / 2), it.th * 0.5, c.top, c.bot, 1, 0);
    const rows = it.bw < 1 ? 0 : rowsOf(reach(it.sim, it.h, pt + it.inset + it.th, 2));
    return { uniforms, width: m.width, height: m.height, rows };
  }
  const body = [pl, pt, it.bw, it.bh];
  const c = BLOOD_COLOURS.button;
  const uniforms = bloodUniforms(it, m.unit, body, it.rad, 4, c.top, c.bot, 0, 1);
  return { uniforms, width: m.width, height: m.height, rows: rowsOf(reach(it.sim, it.h, pt + it.bh, 15)) };
}

/** A picture with every uniform of its shader at 0 and nothing shaded: before the first draw. */
export function blankPicture(kind: LiquidKind): LiquidPicture {
  'worklet';
  const zeros = (n: number) => {
    const a: number[] = [];
    for (let i = 0; i < n; i++) a.push(0);
    return a;
  };
  const common = { uRes: [0, 0], uScale: 1, uTime: 0, uBody: zeros(4) };
  const uniforms: LiquidUniforms =
    kind === 'candle'
      ? { ...common, uFlick: 1, uPool: 0, uR: zeros(RUNS * 4), uRs: zeros(RUNS * 3), uF: zeros(LUMPS) }
      : {
          ...common,
          uRad: 0,
          uBevel: 1,
          uTop: zeros(3),
          uBot: zeros(3),
          uFlow: 0,
          uShadow: 0,
          uD: zeros(LIQUID_MAX_RUNS * 4),
          uDb: zeros(LIQUID_MAX_RUNS),
          uP: zeros(LIQUID_MAX_RUNS * 3),
        };
  return { uniforms, width: 0, height: 0, rows: 0 };
}

// ----------------------------------------------------------------- quality

/** The session's drawing quality and its slow-frame count (70.9). */
export interface LiquidQualityState {
  quality: number;
  slow: number;
  /** The smoothed frame time, ms. */
  pace: number;
  /** The last frame counted, so one frame is counted once however many elements drew in it. */
  frame: number;
}

export function createLiquidQuality(): LiquidQualityState {
  'worklet';
  return { quality: 1, slow: 0, pace: 16.7, frame: -1 };
}

/**
 * The end of `loop()` for a frame in which something was drawn: frames that take over 44 ms for
 * more than 40 drawn frames step the quality from 1 to 0.75, then to 0.55, never back up.
 * Returns true when the quality changed.
 */
export function noteDrawnFrame(s: LiquidQualityState, now: number, gap: number): boolean {
  'worklet';
  if (s.frame === now) return false;
  s.frame = now;
  if (gap >= 250) return false;
  s.pace += (gap - s.pace) * 0.08;
  s.slow = s.pace > LIQUID_SLOW_MS ? s.slow + 1 : 0;
  if (s.slow > LIQUID_SLOW_FRAMES && s.quality > 0.6) {
    s.quality = s.quality > 0.8 ? 0.75 : 0.55;
    s.slow = 0;
    s.pace = 16.7;
    return true;
  }
  return false;
}

// ----------------------------------------------------------------- visibility

export interface LiquidRect {
  pageX: number;
  pageY: number;
  width: number;
  height: number;
}

/** On view: the element meets the window grown by 60 pt on every side (70.5, 70.15). */
export function inLiquidArea(r: LiquidRect, windowWidth: number, windowHeight: number): boolean {
  'worklet';
  const m = LIQUID_MARGIN;
  return r.pageX + r.width > -m && r.pageX < windowWidth + m && r.pageY + r.height > -m && r.pageY < windowHeight + m;
}
