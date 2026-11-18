/**
 * The Spooky_Layer's CSS animations (design/spooky.css) as pure worklet functions of an animation's
 * progress, so the UI thread can pose each layer with no React render (66.5, 66.7). Pure: no React or
 * React Native import.
 *
 *   .haunt::before{...;opacity:.8}  .spooky .live .haunt::before{animation:gutterlight 5.5s linear infinite}
 *   @keyframes gutterlight{0%,100%{opacity:.8}10%{opacity:.68}14%{opacity:.84}45%{opacity:.74}52%{opacity:.86}80%{opacity:.7}86%{opacity:.82}}
 *   .spooky .phone::before{left:-900px;right:0;opacity:.42}  bottom:0;height:48%;background:var(--fog) 0 100%/900px 100% repeat-x
 *   .spooky .phone.live::before{animation:fog 70s linear infinite}  @keyframes fog{to{transform:translate3d(900px,0,0)}}
 *   .dust{opacity:.6}  .spooky .live .dust{animation:dust 80s steps(640) infinite}
 *   @keyframes dust{to{background-position:0 0,193px -181px,-47px -37px,373px -231px,-47px -41px}}
 *   .spooky .live .web{animation:websway var(--d,8s) ease-in-out infinite alternate}
 *   .spooky .live .drape{animation:drapesway var(--d,9s) ease-in-out infinite alternate}
 *   @keyframes websway{from{transform:skewX(-.5deg) rotate(-.25deg)}to{transform:skewX(.6deg) rotate(.3deg)}}
 *   @keyframes drapesway{from{transform:skewX(-1.2deg)}to{transform:skewX(1.4deg)}}
 *   .w-dew circle{opacity:.5}  .spooky .live .w-dew circle:nth-child(odd){animation:glint 3.4s steps(5) infinite alternate}
 *   @keyframes glint{from{opacity:.25}to{opacity:.95}}
 *   .spooky .web.tremble{animation:tremble .5s linear}
 *   @keyframes tremble{0%,100%{transform:rotate(0)}15%{transform:rotate(.9deg) skewX(1deg)}30%{transform:rotate(-.8deg) skewX(-1.2deg)}
 *                      45%{transform:rotate(.6deg)}60%{transform:rotate(-.5deg) skewX(.6deg)}80%{transform:rotate(.25deg)}}
 */

/**
 * The step of the shared motion clock: every looping effect and the Liquid_Renderer change only when
 * the frame clock enters a new step, so they all change on the same frames, about 30 times a second
 * (the Prototype's phone rate, 70.8).
 */
export const MOTION_STEP_MS = 1000 / 30;

/** The motion clock's step at frame time `now` (ms). */
export function motionStep(now: number): number {
  'worklet';
  return Math.floor(now / MOTION_STEP_MS);
}

/** One keyframe: `at` is the offset in [0, 1]. */
interface Key {
  readonly at: number;
  readonly v: number;
}

/** Linear interpolation through keyframes sorted by offset (CSS `linear` timing per interval). */
function through(keys: readonly Key[], p: number): number {
  'worklet';
  if (p <= keys[0].at) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (p === b.at) return b.v;
    if (p < b.at) {
      const a = keys[i - 1];
      return a.v + ((b.v - a.v) * (p - a.at)) / (b.at - a.at);
    }
  }
  return keys[keys.length - 1].v;
}

// ---------------------------------------------------------------- corner light
export const GUTTER_LIGHT_MS = 5500;
/** `.haunt::before { opacity: .8 }`, its look when it is not animating. */
export const GUTTER_LIGHT_REST = 0.8;
const GUTTER_LIGHT: readonly Key[] = [
  { at: 0, v: 0.8 },
  { at: 0.1, v: 0.68 },
  { at: 0.14, v: 0.84 },
  { at: 0.45, v: 0.74 },
  { at: 0.52, v: 0.86 },
  { at: 0.8, v: 0.7 },
  { at: 0.86, v: 0.82 },
  { at: 1, v: 0.8 },
];
/** The corner light's opacity at `p` in [0, 1] of its 5.5 s cycle. */
export function gutterLightOpacity(p: number): number {
  'worklet';
  return through(GUTTER_LIGHT, p);
}

// ---------------------------------------------------------------- floor fog (the near layer only, 66.6)
/** `background-size: 900px 100%`: the tile width, and how far the layer slides each cycle. */
export const FOG_TILE = 900;
export const FOG_MS = 70000;
export const FOG_OPACITY = 0.42;
/** `height: 48%` of the screen. */
export const FOG_HEIGHT_SHARE = 0.48;
/** The fog's slide at `p` in [0, 1) of its cycle, in pt. */
export function fogShift(p: number): number {
  'worklet';
  return p * FOG_TILE;
}

// ---------------------------------------------------------------- dust
export const DUST_MS = 80000;
/** `steps(640)` over 80 s: eight steps a second. */
export const DUST_STEPS = 640;
export const DUST_OPACITY = 0.6;
/** The `to` keyframe's `background-position` of each `.dust` layer, top layer first. */
export const DUST_TO: readonly (readonly [number, number])[] = [
  [0, 0],
  [193, -181],
  [-47, -37],
  [373, -231],
  [-47, -41],
];
/** The dust's step, 0 to 639, at `p` in [0, 1] of its cycle (`steps(640)` jumps at the end of each step). */
export function dustStep(p: number): number {
  'worklet';
  return Math.min(DUST_STEPS - 1, Math.max(0, Math.floor(p * DUST_STEPS)));
}
/** How far a layer has moved from its `from` position at a step, in pt. */
export function dustShift(from: number, to: number, step: number): number {
  'worklet';
  return ((to - from) * step) / DUST_STEPS;
}

// ---------------------------------------------------------------- cobwebs
export interface WebPose {
  /** Degrees. */
  readonly skewX: number;
  /** Degrees, positive clockwise. */
  readonly rotate: number;
  /** CSS `rotate() skewX()` (tremble) rather than `skewX() rotate()` (sway). */
  readonly rotateFirst: boolean;
}

/** No animation: `transform: none`. */
export const WEB_AT_REST: WebPose = { skewX: 0, rotate: 0, rotateFirst: false };

/** `ease-in-out`: CSS `cubic-bezier(.42, 0, .58, 1)`, applied to each half of the alternate cycle. */
export const SWAY_EASING = [0.42, 0, 0.58, 1] as const;

/** A corner web's `websway` pose at eased progress `e` (0 is `from`, 1 is `to`). */
export function webSway(e: number): WebPose {
  'worklet';
  return { skewX: -0.5 + 1.1 * e, rotate: -0.25 + 0.55 * e, rotateFirst: false };
}

/** A drape's `drapesway` pose at eased progress `e`. */
export function drapeSway(e: number): WebPose {
  'worklet';
  return { skewX: -1.2 + 2.6 * e, rotate: 0, rotateFirst: false };
}

export const TREMBLE_MS = 500;
const TREMBLE_ROTATE: readonly Key[] = [
  { at: 0, v: 0 },
  { at: 0.15, v: 0.9 },
  { at: 0.3, v: -0.8 },
  { at: 0.45, v: 0.6 },
  { at: 0.6, v: -0.5 },
  { at: 0.8, v: 0.25 },
  { at: 1, v: 0 },
];
// A keyframe without `skewX()` interpolates against `skewX(0)`.
const TREMBLE_SKEW: readonly Key[] = [
  { at: 0, v: 0 },
  { at: 0.15, v: 1 },
  { at: 0.3, v: -1.2 },
  { at: 0.45, v: 0 },
  { at: 0.6, v: 0.6 },
  { at: 0.8, v: 0 },
  { at: 1, v: 0 },
];
/** A web's `tremble` pose at `p` in [0, 1] of its 0.5 s run. */
export function webTremble(p: number): WebPose {
  'worklet';
  return { skewX: through(TREMBLE_SKEW, p), rotate: through(TREMBLE_ROTATE, p), rotateFirst: true };
}

// ---------------------------------------------------------------- dew glint
export const GLINT_MS = 3400;
/** `.w-dew circle { opacity: .5 }`: every drop when the web is still, and the even drops always. */
export const DEW_OPACITY = 0.5;
/**
 * A glinting drop's opacity at `v`, the directed progress in [0, 1] of the alternate cycle:
 * `steps(5)` over `.25` to `.95`.
 */
export function glintOpacity(v: number): number {
  'worklet';
  const step = Math.floor(Math.min(1, Math.max(0, v)) * 5) / 5;
  return 0.25 + 0.7 * step;
}
