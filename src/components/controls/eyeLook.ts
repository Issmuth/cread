/**
 * Where the Spooky_Theme's eye switches look (68.2): `lookAt()`, `tick()` and `point()` of spooky.js.
 *
 * - A touch anywhere on a screen (`CreadScreen` calls `noteTouch`) is the point every open eye
 *   turns to.
 * - With no touch for 3.5 s, the eyes look at a random point on the screen on their own, all the
 *   same way, each 5 to 14 s; the check runs every 350 ms while an open eye is on a screen in focus
 *   and the Motion_Policy is off.
 * - Each eye turns its pupil up to 3.2 pt toward the point, the whole 3.2 pt once the point is
 *   120 pt or more from the eye's centre.
 *
 * The point lives in one shared value, so each eye measures itself and turns on the UI thread.
 */
import { useEffect } from 'react';
import { Dimensions } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

export interface LookPoint {
  readonly x: number;
  readonly y: number;
  /** Counts the points: 0 until the first look. */
  readonly n: number;
}

/** `now - touched > 3500`. */
export const GLANCE_IDLE_MS = 3500;
/** `setInterval(tick, 350)`. */
export const GLANCE_TICK_MS = 350;
/** `glance = now + 5000 + Math.random() * 9000`. */
export const GLANCE_MIN_MS = 5000;
export const GLANCE_SPREAD_MS = 9000;
/** `k = Math.min(1, d / 120) * 3.2`. */
export const EYE_REACH = 3.2;
export const EYE_FULL_AT = 120;

let point: SharedValue<LookPoint> | null = null;
let count = 0;
let touched = -1e9;
let glance = 0;

export function lookPoint(): SharedValue<LookPoint> {
  point ??= makeMutable<LookPoint>({ x: 0, y: 0, n: 0 });
  return point;
}

/** `lookAt(x, y)`: every open eye turns to the point (page coordinates, pt). */
export function lookAt(x: number, y: number): void {
  count += 1;
  lookPoint().set({ x, y, n: count });
}

/** A touch at a page point: the eyes turn to it, and the glances wait 3.5 s. */
export function noteTouch(x: number, y: number, now: number = Date.now()): void {
  touched = now;
  lookAt(x, y);
}

/** One `tick()`: a glance at a random point when it is due. Returns true when the eyes glanced. */
export function glanceTick(now: number, width: number, height: number, random: () => number = Math.random): boolean {
  if (now - touched <= GLANCE_IDLE_MS || now <= glance) return false;
  glance = now + GLANCE_MIN_MS + random() * GLANCE_SPREAD_MS;
  lookAt(random() * width, random() * height);
  return true;
}

/** Forget every touch and glance (tests). */
export function resetEyeLook(): void {
  touched = -1e9;
  glance = 0;
  count = 0;
  lookPoint().set({ x: 0, y: 0, n: 0 });
}

/** The pupil's offset in pt for a point `dx`, `dy` from the eye's centre, to 0.1 pt as `f()` rounds. */
export function eyeOffset(dx: number, dy: number): [number, number] {
  'worklet';
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, d / EYE_FULL_AT) * EYE_REACH;
  return [Number(((dx / d) * k).toFixed(1)), Number(((dy / d) * k).toFixed(1))];
}

let users = 0;
let timer: ReturnType<typeof setInterval> | null = null;

/** Runs the glance clock while at least one caller has `on`. */
export function useEyeGlances(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    users += 1;
    timer ??= setInterval(() => {
      const { width, height } = Dimensions.get('window');
      glanceTick(Date.now(), width, height);
    }, GLANCE_TICK_MS);
    return () => {
      users -= 1;
      if (users === 0 && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, [on]);
}
