/**
 * The spiders of a screen (Requirement 67.2 to 67.8): who lives where (`WANTS`), what each one draws
 * from the screen's generator when it is set down, and how each one moves on its slow clock and runs
 * from a touch. Ported from `addDangler`, `addCrawler`, `addSitter` and `build()` in design/spooky.js
 * (lines 95 to 128 and 235 to 255). Pure: no React or React Native import.
 *
 * Every random number comes from the screen's own generator, carried on from where the webs stopped
 * (`rngAfterWebs`), in the Prototype's order: the screen's roll, then each spider's kind and set-down
 * numbers, then each tick and touch as they happen.
 *
 * The crawler's path and its sense point are worklets, so the UI thread can pose the crawler on its
 * path from the animated distance alone (67.15).
 */
import type { Rng } from './rng';
import type { SpiderKind } from './spookyArt';
import { PROTOTYPE_PHONE_WIDTH, rngAfterWebs, type SpookyScene, type SpookyScreenId } from './spookyScene';

export type ActorBehavior = 'dangler' | 'crawler' | 'sitter';

/** `WANTS`: the screens whose spiders are set; every other screen rolls for one. */
export const WANTS: Readonly<Partial<Record<SpookyScreenId, readonly ActorBehavior[]>>> = {
  shelf: ['crawler', 'sitter'],
  welcome: ['crawler'],
  today: ['sitter'],
  library: ['dangler', 'crawler'],
  streak: ['dangler'],
  drawer: ['dangler'],
  checkpoint: ['crawler'],
  settings: ['sitter'],
  readalong: ['sitter'],
  reader: [],
  aids: [],
};

/** `WANTS[id] || (roll < .22 ? ['dangler'] : roll < .46 ? ['crawler'] : roll < .7 ? ['sitter'] : [])`. */
export function screenWants(screen: SpookyScreenId, roll: number): readonly ActorBehavior[] {
  const set = WANTS[screen];
  if (set !== undefined) return set;
  return roll < 0.22 ? ['dangler'] : roll < 0.46 ? ['crawler'] : roll < 0.7 ? ['sitter'] : [];
}

/** `host.clientHeight || 852`. */
export const PROTOTYPE_PHONE_HEIGHT = 852;
/** `setInterval(tick, 350)`: every actor's slow clock. */
export const ACTOR_TICK_MS = 350;

/** `spider(kind, zoom)` of each behaviour. */
export const SPIDER_ZOOM: Readonly<Record<ActorBehavior | 'hatch', number>> = { dangler: 0.8, crawler: 0.7, sitter: 0.7, hatch: 1.5 };
/** `reach`: how close a touch must come to the spider's centre to set it off (67.4, 67.6, 67.8). */
export const SPIDER_REACH: Readonly<Record<ActorBehavior, number>> = { dangler: 78, crawler: 62, sitter: 84 };

/** `.spdr.walk .leg { animation: leg var(--gait, .3s) }`, `.spdr.fast { --gait: .1s }`. */
export const GAIT_MS = 300;
export const FAST_GAIT_MS = 100;
/** `@keyframes leg { from { rotate(-12deg) } to { rotate(12deg) } }`. */
export const LEG_SWING_DEG = 12;

/** `.dangle .thread, .dangle .spdr { transition: ... cubic-bezier(.45,0,.3,1) }`. */
export const DANGLE_EASING = [0.45, 0, 0.3, 1] as const;
/** `.spooky .live .dangle { animation: pendulum 4.6s ease-in-out infinite alternate }`, ±2.6°. */
export const PENDULUM_MS = 4600;
export const PENDULUM_DEG = 2.6;
/** `.dangle .spdr { transform: translate(-50%, -28%) rotate(180deg) }`. */
export const DANGLE_SPIDER_LIFT = 0.28;
/** `.sit { transition: top, right, left var(--t) ease-in }`. */
export const SIT_EASING = [0.42, 0, 1, 1] as const;
/** `place(5, 5, .28)`: the corner a sitter bolts to. */
export const SIT_CORNER = 5;

/** A spider's move: to a drop (dangler) or a distance along the path (crawler), over `seconds`. */
export interface SpiderMove {
  readonly to: number;
  readonly seconds: number;
  /** `stride(sp, sec, fast)`: the legs step at the fast gait. */
  readonly fast: boolean;
}

export interface CrawlerMove extends SpiderMove {
  /** `.crawl.rev`: walking the path backwards, so the spider turns about. */
  readonly reversed: boolean;
}

/** Where a sitter goes: `x` in from its web's side of the screen, `y` down from the top. */
export interface SitterPlace {
  readonly x: number;
  readonly y: number;
  readonly seconds: number;
}

export interface DanglerSpec {
  readonly behavior: 'dangler';
  readonly kind: SpiderKind;
  /** `left` of the thread, in pt. */
  readonly x: number;
  /** The longest drop, 60 to 140 pt. */
  readonly max: number;
  /** The drop it is set down at. */
  readonly drop: number;
}

export interface CrawlerSpec {
  readonly behavior: 'crawler';
  readonly kind: SpiderKind;
  readonly path: CrawlPath;
  /** `offset-distance` it is set down at. */
  readonly dist: number;
  readonly dir: 1 | -1;
}

export interface SitterSpec {
  readonly behavior: 'sitter';
  readonly kind: SpiderKind;
  /** Sits in a web in the top left corner (`.sit.l`). */
  readonly left: boolean;
  /** `--r` in degrees. */
  readonly rotate: number;
  /** Its seat in the web: `web.S - web.hx` in from the web's side, `web.hy` down. */
  readonly home: { readonly x: number; readonly y: number };
}

export type SpiderSpec = DanglerSpec | CrawlerSpec | SitterSpec;

export interface DanglerBrain {
  readonly behavior: 'dangler';
  readonly spec: DanglerSpec;
  readonly state: { drop: number; next: number };
  tick(now: number): SpiderMove | null;
  react(now: number): SpiderMove | null;
}

export interface CrawlerBrain {
  readonly behavior: 'crawler';
  readonly spec: CrawlerSpec;
  readonly state: { dist: number; dir: 1 | -1; next: number };
  tick(now: number): CrawlerMove | null;
  react(now: number): CrawlerMove;
}

export interface SitterBrain {
  readonly behavior: 'sitter';
  readonly spec: SitterSpec;
  readonly state: { hidden: boolean; back: number };
  tick(now: number): SitterPlace | null;
  react(now: number): SitterPlace | null;
}

export type SpiderBrain = DanglerBrain | CrawlerBrain | SitterBrain;

/** `addDangler`: hangs on a thread, drops to a new length every 10 to 26 s, reels up from a touch. */
export function createDangler(spec: DanglerSpec, R: Rng): DanglerBrain {
  const state = { drop: spec.drop, next: 0 };
  return {
    behavior: 'dangler',
    spec,
    state,
    tick(now) {
      if (now < state.next) return null;
      const to = 16 + R() * (spec.max - 16);
      const seconds = 2.6 + R() * 2.6;
      state.drop = to;
      state.next = now + 10000 + R() * 16000;
      return { to, seconds, fast: false };
    },
    react(now) {
      if (state.drop <= 10) return null;
      state.drop = 4;
      state.next = now + 2800;
      return { to: 4, seconds: 0.42, fast: true };
    },
  };
}

/** `addCrawler`: walks the screen's edge in bursts, sometimes turning back, and runs from a touch. */
export function createCrawler(spec: CrawlerSpec, R: Rng): CrawlerBrain {
  const state: CrawlerBrain['state'] = { dist: spec.dist, dir: spec.dir, next: 0 };
  return {
    behavior: 'crawler',
    spec,
    state,
    tick(now) {
      if (now < state.next) return null;
      if (R() < 0.14) state.dir = state.dir > 0 ? -1 : 1;
      const step = 28 + R() * 120;
      const seconds = step / (24 + R() * 22);
      state.dist += step * state.dir;
      state.next = now + seconds * 1000 + 4000 + R() * 5000 + R() * 4500;
      return { to: state.dist, seconds, fast: false, reversed: state.dir < 0 };
    },
    react(now) {
      state.dist += (150 + R() * 90) * state.dir;
      state.next = now + 1900;
      return { to: state.dist, seconds: 0.5, fast: true, reversed: state.dir < 0 };
    },
  };
}

/** `addSitter`: sits in the main web, bolts for the corner from a touch, comes back 2.6 to 5.2 s later. */
export function createSitter(spec: SitterSpec, R: Rng): SitterBrain {
  const state = { hidden: false, back: 0 };
  return {
    behavior: 'sitter',
    spec,
    state,
    tick(now) {
      if (!state.hidden || now <= state.back) return null;
      state.hidden = false;
      return { x: spec.home.x, y: spec.home.y, seconds: 1.8 };
    },
    react(now) {
      if (state.hidden) return null;
      state.hidden = true;
      state.back = now + 2600 + R() * 2600;
      return { x: SIT_CORNER, y: SIT_CORNER, seconds: 0.28 };
    },
  };
}

export interface SpiderCast {
  readonly brains: readonly SpiderBrain[];
}

/**
 * `build()` for one screen: the roll, then each wanted spider in turn, drawing from the screen's
 * generator in the Prototype's order. `height` is the screen's height (`host.clientHeight || 852`).
 */
export function castSpiders(scene: SpookyScene, height: number): SpiderCast {
  const R = rngAfterWebs(scene);
  const W = scene.width || PROTOTYPE_PHONE_WIDTH;
  const H = height || PROTOTYPE_PHONE_HEIGHT;
  const wants = screenWants(scene.screen, R());
  const brains: SpiderBrain[] = [];
  for (const want of wants) {
    if (want === 'dangler') {
      const kind: SpiderKind = R() < 0.7 ? 'widow' : 'orb';
      const x = 130 + R() * (W - 250);
      const max = 60 + R() * 80;
      const drop = 24 + R() * (max - 24);
      brains.push(createDangler({ behavior: 'dangler', kind, x, max, drop }, R));
    }
    if (want === 'crawler') {
      const kind: SpiderKind = R() < 0.6 ? 'cellar' : 'orb';
      const dist = 40000 + R() * 2400;
      const dir = R() < 0.5 ? 1 : -1;
      brains.push(createCrawler({ behavior: 'crawler', kind, path: crawlPath(W, H), dist, dir }, R));
    }
    if (want === 'sitter') {
      const kind: SpiderKind = R() < 0.6 ? 'orb' : 'widow';
      const web = scene.main;
      const rotate = (web.left ? -1 : 1) * (30 + R() * 20);
      brains.push(createSitter({ behavior: 'sitter', kind, left: web.left, rotate, home: { x: web.size - web.hx, y: web.hy } }, R));
    }
  }
  return { brains };
}

// ---------------------------------------------------------------- the crawler's path

/**
 * `M${m + r} ${m}H${W - m - r}Q${W - m} ${m} ${W - m} ${m + r}V...Z` with `m = 13`, `r = 30`: a
 * rectangle 13 pt inside the screen with quadratic corners, walked clockwise from the top left.
 */
export interface CrawlPath {
  readonly width: number;
  readonly height: number;
  readonly inset: number;
  readonly corner: number;
  /** The straight runs along the top and bottom, and down the sides. */
  readonly across: number;
  readonly down: number;
  /** The length of one quadratic corner. */
  readonly bend: number;
  readonly length: number;
}

export const CRAWL_INSET = 13;
export const CRAWL_CORNER = 30;

/** `∫ √(v² + ¼) dv`, the antiderivative behind a quadratic corner's length. */
function bendIntegral(v: number): number {
  'worklet';
  const s = Math.sqrt(v * v + 0.25);
  return (v * s) / 2 + Math.log(v + s) / 8;
}

/**
 * Length from the start of a corner of leg `r` to its parameter `t`: the corner is
 * `B(t) = (r(2t − t²), r t²)`, so `|B′(t)| = 2r √((1 − t)² + t²) = 2√2 r √((t − ½)² + ¼)`.
 */
function bendLength(r: number, t: number): number {
  'worklet';
  return 2 * Math.SQRT2 * r * (bendIntegral(t - 0.5) - bendIntegral(-0.5));
}

export function crawlPath(width: number, height: number): CrawlPath {
  const m = CRAWL_INSET;
  const r = CRAWL_CORNER;
  const across = width - 2 * m - 2 * r;
  const down = height - 2 * m - 2 * r;
  const bend = bendLength(r, 1);
  return { width, height, inset: m, corner: r, across, down, bend, length: 2 * across + 2 * down + 4 * bend };
}

export interface PathPoint {
  readonly x: number;
  readonly y: number;
  /** The direction of travel in degrees, clockwise from +x (CSS `offset-rotate: auto`). */
  readonly angle: number;
}

/**
 * The point `dist` along the closed path, wrapped as CSS wraps `offset-distance` on a closed path,
 * and the direction of the path there.
 */
export function pointOnPath(path: CrawlPath, dist: number): PathPoint {
  'worklet';
  const { width: W, height: H, inset: m, corner: r, across, down, bend, length } = path;
  let d = ((dist % length) + length) % length;
  for (let k = 0; k < 4; k++) {
    const run = k % 2 === 0 ? across : down;
    let lx: number;
    let ly: number;
    let la: number;
    if (d <= run) {
      lx = d;
      ly = 0;
      la = 0;
    } else if (d - run <= bend || k === 3) {
      const s = Math.min(d - run, bend);
      // Invert the corner's arc length by bisection: it rises with t.
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 28; i++) {
        const mid = (lo + hi) / 2;
        if (bendLength(r, mid) < s) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) / 2;
      lx = run + r * (2 * t - t * t);
      ly = r * t * t;
      la = (Math.atan2(t, 1 - t) * 180) / Math.PI;
    } else {
      d -= run + bend;
      continue;
    }
    // Each side is the top side turned k quarter turns clockwise about its own start.
    const sx = k === 0 ? m + r : k === 1 ? W - m : k === 2 ? W - m - r : m;
    const sy = k === 0 ? m : k === 1 ? m + r : k === 2 ? H - m : H - m - r;
    const gx = k === 0 ? lx : k === 1 ? -ly : k === 2 ? -lx : ly;
    const gy = k === 0 ? ly : k === 1 ? lx : k === 2 ? -ly : -lx;
    return { x: sx + gx, y: sy + gy, angle: k * 90 + la };
  }
  return { x: m + r, y: m, angle: 0 };
}

/** `offset-rotate: auto 90deg`, or `auto -90deg` on `.crawl.rev`: the head-up spider faces its way. */
export function crawlerTurn(angle: number, reversed: boolean): number {
  'worklet';
  return angle + (reversed ? -90 : 90);
}

// ---------------------------------------------------------------- where each spider senses a touch

/**
 * The centre of a dangler's spider, which `react()` measures: the spider box (`size` square) sits
 * at `top: drop` under the thread, lifted 28 % of its height, and the whole `.dangle` swings
 * `swingDeg` about the top of the thread at `x`.
 */
export function danglerCentre(x: number, drop: number, size: number, swingDeg: number): readonly [number, number] {
  'worklet';
  const reach = drop + (0.5 - DANGLE_SPIDER_LIFT) * size;
  const a = (swingDeg * Math.PI) / 180;
  return [x - reach * Math.sin(a), reach * Math.cos(a)];
}

/** The centre of a sitter `x` in from its side (`.sit` right, `.sit.l` left) of a screen `width` wide. */
export function sitterCentre(left: boolean, x: number, y: number, width: number): readonly [number, number] {
  'worklet';
  return [left ? x : width - x, y];
}

/** Whether a touch at (`tx`, `ty`) comes within `reach` of a spider centred at (`cx`, `cy`). */
export function withinReach(tx: number, ty: number, cx: number, cy: number, reach: number): boolean {
  'worklet';
  return Math.hypot(tx - cx, ty - cy) < reach;
}

/**
 * A leg's turn about its hip at gait progress `e` (eased, 0 to 1 and back): `.leg.a` swings
 * −12° to 12°, `.leg.b` the other way (`alternate-reverse`), and a leg at rest stands straight.
 */
export function legSwing(gait: 'a' | 'b', walking: boolean, e: number): number {
  'worklet';
  if (!walking) return 0;
  const swing = -LEG_SWING_DEG + 2 * LEG_SWING_DEG * e;
  return gait === 'a' ? swing : -swing;
}

/**
 * A leg's path turned `deg` clockwise about its hip (`.leg { transform-origin }` is the hip in the
 * leg's own box), as `M hip L knee L foot`.
 */
export function steppedLeg(joints: readonly (readonly [number, number])[], deg: number): string {
  'worklet';
  const [hx, hy] = joints[0];
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  let d = `M${hx} ${hy}`;
  for (let i = 1; i < joints.length; i++) {
    const dx = joints[i][0] - hx;
    const dy = joints[i][1] - hy;
    d += `L${hx + dx * c - dy * s} ${hy + dx * s + dy * c}`;
  }
  return d;
}

/** The pendulum's swing at eased progress `e` of the 4.6 s cycle, or at rest. */
export function pendulumSwing(live: boolean, e: number): number {
  'worklet';
  return live ? -PENDULUM_DEG + 2 * PENDULUM_DEG * e : 0;
}
