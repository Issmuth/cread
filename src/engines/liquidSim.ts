/**
 * Liquid_Sim (Requirement 69): the SIM part of `liquid.js` (lines 29 to 129), ported with the
 * Prototype's constants and arithmetic, plus the pure helpers of its frame loop (`reach`,
 * `atRest`, the 0.034 s sub-steps capped at 0.3 s, and the rest / wake of the drips).
 *
 * Every function is marked `'worklet'` and all state lives in plain objects, so the
 * Liquid_Renderer can step it on the UI thread from shared values and Jest can call the same
 * functions directly (69.10). No React, React Native, Skia or DOM import (69.1).
 *
 * Randomness: the Prototype hands each element one `R = rng(seed)` closure shared by its drips
 * (or its wax). A closure cannot live in a shared value, so here `R` is the generator's state,
 * `{ s }`, and `nextRandom(R)` is the same mulberry32 step as `rng()` in `rng.ts`. A seed gives
 * the Prototype's sequence, and the draws happen in the Prototype's order (69.6).
 */

// ----------------------------------------------------------------- random source

/** The state of one seeded generator: `nextRandom` gives the sequence of `rng(seed)`. */
export interface RngState {
  s: number;
}

export function createRand(seed: number): RngState {
  'worklet';
  return { s: seed };
}

/** The next number in [0, 1): `rng()` of `liquid.js` line 25, with its seed kept in `R.s`. */
export function nextRandom(R: RngState): number {
  'worklet';
  let seed = R.s | 0;
  seed = (seed + 0x6d2b79f5) | 0;
  R.s = seed;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export type Range = readonly [number, number];

function lerp(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

function pick(R: RngState, range: Range): number {
  'worklet';
  return range[0] + nextRandom(R) * (range[1] - range[0]);
}

// ----------------------------------------------------------------- blood

export interface BloodConfig {
  bead: Range;
  neck: Range;
  root: number;
  len: Range;
  swell: Range;
  wait: Range;
  acc: number;
  vmax: number;
  fall: number;
}

export type BloodKind = 'button' | 'small' | 'bar';

/** `BLOOD` of `liquid.js` (69.2). */
export const BLOOD: Readonly<Record<BloodKind, BloodConfig>> = {
  button: { bead: [1.9, 2.9], neck: [0.75, 1.15], root: 2.5, len: [7, 22], swell: [1.6, 4], wait: [4, 16], acc: 13, vmax: 15, fall: 58 },
  small: { bead: [1.6, 2.3], neck: [0.7, 1], root: 2.2, len: [5, 12], swell: [1.6, 4], wait: [5, 18], acc: 13, vmax: 14, fall: 44 },
  bar: { bead: [1.5, 2.3], neck: [0.65, 0.95], root: 2, len: [4, 11], swell: [2, 5], wait: [6, 20], acc: 11, vmax: 12, fall: 38 },
};

/** Gravity for a free drop, pt per second squared (69.2). */
export const G = 640;

/**
 * - `wait` nothing shows; `swell` a bead gathers on the edge; `run` it creeps down, speeding up;
 *   `pinch` the thread closes above the bead; `recoil` the thread springs back (69.3).
 * - `rest` is the still pose of `restDrips` (69.9); `posed` is the Prototype's `pose()` check pose.
 */
export type DripPhase = 'wait' | 'swell' | 'run' | 'pinch' | 'recoil' | 'rest' | 'posed';

export interface DripState {
  x: number;
  phase: DripPhase;
  /** Seconds left to wait, or pinch progress from 0 to 1. */
  t: number;
  len: number;
  bead: number;
  neck: number;
  /** Radius where the run joins the edge. */
  root: number;
  v: number;
  /** The run's maximum length, its target bead and thread, and its swell time: drawn at swell. */
  max: number;
  beadTo: number;
  neckTo: number;
  swell: number;
  cfg: BloodConfig;
}

export interface DropState {
  x: number;
  y: number;
  r: number;
  vy: number;
  /** The fall distance: past it the drop is gone. */
  far: number;
}

/** `makeDrip()`. `max`, `beadTo`, `neckTo` and `swell` start at 0 and are drawn at swell. */
export function makeDrip(R: RngState, cfg: BloodConfig, x: number): DripState {
  'worklet';
  const t = pick(R, cfg.wait) * nextRandom(R);
  return { x, phase: 'wait', t, len: 0, bead: 0, neck: 0, root: 0, v: 0, max: 0, beadTo: 0, neckTo: 0, swell: 0, cfg };
}

/** `stepDrip()`: one step of `dt` s; a drop is pushed to `drops` at the end of pinch (69.3). */
export function stepDrip(d: DripState, R: RngState, dt: number, drops: DropState[]): void {
  'worklet';
  const c = d.cfg;
  if (d.phase === 'wait') {
    d.t -= dt;
    if (d.t <= 0) {
      d.phase = 'swell';
      d.max = pick(R, c.len);
      d.beadTo = pick(R, c.bead);
      d.neckTo = pick(R, c.neck);
      d.swell = pick(R, c.swell);
      d.bead = 0.05;
      d.v = 0;
    }
  } else if (d.phase === 'swell') {
    d.bead = Math.min(d.beadTo, d.bead + (d.beadTo * dt) / d.swell);
    d.len = d.bead * 0.45;
    d.neck = d.bead * 0.85;
    d.root = (c.root * d.bead) / d.beadTo;
    if (d.bead >= d.beadTo) d.phase = 'run';
  } else if (d.phase === 'run') {
    d.root = c.root;
    d.v = Math.min(c.vmax, d.v + c.acc * dt);
    d.len += d.v * dt;
    const k = Math.min(1, d.len / d.max);
    d.neck = lerp(d.bead * 0.85, d.neckTo, 1 - Math.pow(1 - k, 1.7));
    if (k >= 1) {
      d.phase = 'pinch';
      d.t = 0;
    }
  } else if (d.phase === 'pinch') {
    d.t += dt / 0.2;
    d.v += c.acc * 2 * dt;
    d.len += d.v * dt;
    d.neck = d.neckTo * Math.max(0, 1 - d.t);
    if (d.t >= 1) {
      drops.push({ x: d.x, y: d.len, r: d.bead, vy: d.v, far: d.len + c.fall });
      d.phase = 'recoil';
      d.bead = d.neckTo * 0.9;
      d.neck = d.neckTo * 0.5;
    }
  } else if (d.phase === 'recoil') {
    d.len -= (d.len * 9 + 24) * dt;
    d.bead *= 1 - 3 * dt;
    d.root = c.root * Math.min(1, Math.max(0, d.len) / 5);
    if (d.len <= 0.6) {
      d.phase = 'wait';
      d.len = 0;
      d.bead = 0;
      d.root = 0;
      d.t = pick(R, c.wait);
    }
  }
}

/** `stepDrops()`: free fall; a drop shrinks near its fall distance and goes past it or below r 0.25 (69.4). */
export function stepDrops(drops: DropState[], dt: number): void {
  'worklet';
  for (let i = drops.length - 1; i >= 0; i--) {
    const p = drops[i];
    p.vy += G * dt;
    p.y += p.vy * dt;
    if (p.y > p.far - 10) p.r -= p.r * 9 * dt;
    if (p.y > p.far || p.r < 0.25) drops.splice(i, 1);
  }
}

/** `hurry()`: a press sends every run on its way at once (69.8). */
export function hurry(drips: DripState[], R: RngState): void {
  'worklet';
  for (const d of drips) {
    if (d.phase === 'wait') d.t = Math.min(d.t, 0.05 + nextRandom(R) * 0.3);
    else if (d.phase === 'swell') d.swell = Math.min(d.swell, 0.5);
    else if (d.phase === 'run') d.v = Math.max(d.v, d.cfg.vmax);
  }
}

/** `restDrips()`: the still picture when motion is off, short runs at rest (69.9). */
export function restDrips(drips: DripState[], R: RngState): void {
  'worklet';
  for (const d of drips) {
    const c = d.cfg;
    d.bead = pick(R, c.bead);
    d.neck = pick(R, c.neck) * 1.3;
    d.root = c.root;
    d.len = pick(R, c.len) * (0.2 + nextRandom(R) * 0.5);
    d.phase = 'rest';
  }
}

/** The frame loop's wake-up: when motion comes back, a resting drip waits 1 s from empty. */
export function wakeDrips(drips: DripState[]): void {
  'worklet';
  for (const d of drips) {
    if (d.phase === 'rest') {
      d.phase = 'wait';
      d.len = 0;
      d.bead = 0;
      d.root = 0;
      d.t = 1;
    }
  }
}

/** What `atRest` and `reach` read of an element. */
export interface DripHost {
  drips: DripState[];
  drops: DropState[];
}

/** `atRest()`: no drop in the air and every drip waiting, resting or posed: a still picture. */
export function atRest(it: DripHost): boolean {
  'worklet';
  return !it.drops.length && it.drips.every((d) => d.phase === 'wait' || d.phase === 'rest' || d.phase === 'posed');
}

/**
 * `reach()`: the lowest row a body and what runs from it reach, for an element `h` pt tall:
 * its foot plus `under`, the tip of each run, each falling drop.
 */
export function reach(it: DripHost, h: number, foot: number, under: number): number {
  'worklet';
  let y = foot + under;
  for (const d of it.drips) if (d.len > 0 || d.bead > 0) y = Math.max(y, foot + d.len + d.bead + 4);
  for (const p of it.drops) y = Math.max(y, foot + p.y + p.r + 4);
  return Math.min(h, y);
}

// ----------------------------------------------------------------- frame steps

/** The longest single step, and the most time one frame may carry (69.7). */
export const SUB_STEP = 0.034;
export const MAX_FRAME = 0.3;

export interface SubSteps {
  /** Number of equal steps. */
  n: number;
  /** Length of each step, s. */
  h: number;
}

/** The loop's `dt = min(.3, gap || 0)`, split into `n = max(1, ceil(dt / .034))` steps of `dt / n`. */
export function subSteps(dt: number): SubSteps {
  'worklet';
  const d = Math.min(MAX_FRAME, dt || 0);
  const n = Math.max(1, Math.ceil(d / SUB_STEP));
  return { n, h: d / n };
}

/** One element's blood: its generator, configuration, drips and drops. */
export interface BloodSimState extends DripHost {
  R: RngState;
  cfg: BloodConfig;
  /** Set once the rest pose has been taken while motion is off. */
  rested: boolean;
}

export function createBloodSim(seed: number, cfg: BloodConfig): BloodSimState {
  'worklet';
  return { R: createRand(seed), cfg, drips: [], drops: [], rested: false };
}

/** A button's `it.step`: every drip, then the drops. */
export function stepBlood(sim: BloodSimState, dt: number): void {
  'worklet';
  for (const d of sim.drips) stepDrip(d, sim.R, dt, sim.drops);
  stepDrops(sim.drops, dt);
}

/**
 * One frame of `dt` s, as the loop runs it. Motion off: take the rest pose once and step
 * nothing (69.9). Motion on: wake resting drips, then step in sub-steps (69.7).
 * Returns false when nothing changed (motion off and already resting).
 */
export function advanceBlood(sim: BloodSimState, dt: number, calm: boolean): boolean {
  'worklet';
  if (calm) {
    if (sim.rested) return false;
    sim.rested = true;
    restDrips(sim.drips, sim.R);
    return true;
  }
  sim.rested = false;
  wakeDrips(sim.drips);
  const { n, h } = subSteps(dt);
  for (let k = 0; k < n; k++) stepBlood(sim, h);
  return true;
}

// ----------------------------------------------------------------- wax

/** Wax runs, foot lumps, and the rim: half the height of the top on screen (`RY` in the wax shader) (69.2). */
export const RUNS = 8;
export const LUMPS = 8;
export const RIM = 5.2;

export type WaxRunPhase = 'free' | 'hot' | 'set' | 'sink';

export interface WaxRunState {
  x: number;
  len: number;
  /** Target length. */
  to: number;
  neck: number;
  bead: number;
  /** 1 molten, 0 set. */
  heat: number;
  /** Presence: 1 shown, falling to 0 as it sinks. */
  show: number;
  /** Width as seen: 1 facing us, less round the side. */
  wf: number;
  state: WaxRunPhase;
  /** On the left or right edge, in profile. */
  edge: boolean;
  /** Runs all the way to the foot. */
  full: boolean;
  /** Seconds to cool. */
  cool: number;
  speed: number;
  /** Seconds since it set. */
  age: number;
}

export interface WaxSimState {
  R: RngState;
  w: number;
  h: number;
  runs: WaxRunState[];
  /** Radius of each lump at the foot. */
  foot: number[];
  /** Seconds to the next start or sink. */
  next: number;
  /** How far the puddle at the foot has spread. */
  pool: number;
  /** Set once the still picture has been taken while motion is off. */
  rested: boolean;
}

/** `runRoom()`: the longest a run at `x` can be before it reaches the foot. */
export function runRoom(wax: WaxSimState, x: number): number {
  'worklet';
  const u = Math.max(-1, Math.min(1, (x - wax.w / 2) / (wax.w / 2)));
  return wax.h - RIM - RIM * Math.sqrt(1 - u * u) - 1;
}

/** `startRun()`: a run starts round the candle; `side` forces the left (-1) or right (1) edge. */
export function startRun(wax: WaxSimState, side: -1 | 0 | 1 = 0): WaxRunState {
  'worklet';
  const R = wax.R;
  const r = wax.runs.find((o) => o.state === 'free') || wax.runs[0];
  const hw = wax.w / 2;
  r.neck = 1.4 + nextRandom(R) * 0.9;
  r.bead = 2.4 + nextRandom(R) * 1;
  for (let tries = 0; tries < 8; tries++) {
    // keep clear of the runs already there
    const edge = side || (nextRandom(R) < 0.3 ? (nextRandom(R) < 0.5 ? -1 : 1) : 0);
    // the angle round the candle, 0 facing us
    const th = ((edge ? edge * (80 + nextRandom(R) * 14) : (nextRandom(R) * 2 - 1) * 68) * Math.PI) / 180;
    r.x = hw + Math.sin(th) * (hw + (edge ? r.neck * 0.5 : 0));
    r.wf = edge ? 0.8 : Math.max(0.55, Math.cos(th));
    r.edge = !!edge;
    if (!wax.runs.some((o) => o !== r && o.state !== 'free' && Math.abs(o.x - r.x) < 7.5)) break;
  }
  const room = runRoom(wax, r.x);
  // a few go all the way to the foot, never more than two at once
  r.full = !r.edge && nextRandom(R) < 0.3 && wax.runs.filter((o) => o !== r && o.state !== 'free' && o.full).length < 2;
  if (r.full) r.neck = 0.9 + nextRandom(R) * 0.5; // and a long run is a thin one
  r.to = r.full
    ? room
    : r.edge
      ? wax.h * (0.12 + nextRandom(R) * 0.38)
      : Math.min(room - 4, wax.h * (0.15 + nextRandom(R) * 0.6));
  if (r.edge) r.bead += 0.6;
  r.len = 0;
  r.heat = 1;
  r.show = 1;
  r.cool = (r.full ? 9 : 5) + nextRandom(R) * 6;
  r.speed = (r.to / r.cool) * (r.full ? 2.4 : 1.25);
  r.state = 'hot';
  r.age = 0;
  return r;
}

/** `makeWax()`: a `w` x `h` candle with some wax gathered at the foot and 6 set runs. */
export function makeWax(R: RngState, w: number, h: number): WaxSimState {
  'worklet';
  const runs: WaxRunState[] = [];
  const foot: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    runs.push({ x: 0, len: 0, to: 0, neck: 0, bead: 0, heat: 0, show: 0, wf: 1, state: 'free', edge: false, full: false, cool: 0, speed: 0, age: 0 });
  }
  for (let i = 0; i < LUMPS; i++) foot.push(i === 0 || i === LUMPS - 1 ? 2 + nextRandom(R) * 1.6 : 3.2 + nextRandom(R) * 3.2);
  const next = 1 + nextRandom(R) * 3;
  const pool = 1 + nextRandom(R) * 2;
  const wax: WaxSimState = { R, w, h, runs, foot, next, pool, rested: false };
  for (let i = 0; i < 6; i++) {
    const r = startRun(wax, i === 0 ? -1 : i === 1 ? 1 : 0);
    r.len = r.full ? r.to : r.to * (0.55 + nextRandom(R) * 0.45);
    r.heat = 0;
    r.state = 'set';
    r.age = nextRandom(R) * 30;
  }
  return wax;
}

/** `stepWax()`: hot runs slide and cool, full ones feed the foot; every so often one starts or the oldest sinks. */
export function stepWax(wax: WaxSimState, dt: number): void {
  'worklet';
  for (const r of wax.runs) {
    if (r.state === 'hot') {
      r.heat = Math.max(0, r.heat - dt / r.cool);
      r.len = Math.min(r.to, r.len + r.speed * r.heat * dt);
      if (r.full && r.len >= r.to - 0.5) {
        // it has reached the foot: the lump there grows, and the puddle spreads
        const k = Math.max(0, Math.min(LUMPS - 1, Math.floor(((r.x + 5) / (wax.w + 10)) * LUMPS)));
        wax.foot[k] = Math.min(7, wax.foot[k] + 0.5 * r.heat * dt);
        wax.pool = Math.min(6, wax.pool + 0.25 * r.heat * dt);
      }
      if (r.heat <= 0.02) {
        r.state = 'set';
        r.heat = 0;
      }
    } else if (r.state === 'set') r.age += dt;
    else if (r.state === 'sink') {
      r.show -= dt / 2.5;
      if (r.show <= 0) {
        r.show = 0;
        r.state = 'free';
      }
    }
  }
  wax.next -= dt;
  if (wax.next <= 0) {
    wax.next = 9 + nextRandom(wax.R) * 12;
    if (!wax.runs.some((r) => r.state === 'free')) {
      let old: WaxRunState | null = null;
      for (const r of wax.runs) if (r.state === 'set' && (!old || r.age > old.age)) old = r;
      if (old) old.state = 'sink';
    } else startRun(wax);
  }
}

/**
 * One frame of `dt` s for a candle. Motion off: nothing steps, and only the first such frame
 * reports a change. Motion on: sub-steps (69.7). Returns false when nothing changed.
 */
export function advanceWax(wax: WaxSimState, dt: number, calm: boolean): boolean {
  'worklet';
  if (calm) {
    if (wax.rested) return false;
    wax.rested = true;
    return true;
  }
  wax.rested = false;
  const { n, h } = subSteps(dt);
  for (let k = 0; k < n; k++) stepWax(wax, h);
  return true;
}
