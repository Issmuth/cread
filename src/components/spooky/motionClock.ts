/**
 * The motion clock: one app-wide time in ms that every looping effect and every Liquid_Element reads
 * (70.8).
 *
 * It moves in steps of `MOTION_STEP_MS`, about 30 a second, and only while something on a live
 * screen uses it. Since all of them read the same value, they all change on the same frames: the
 * screen is drawn about 30 times a second however many effects it shows, and not at all between
 * steps. Separate animations, even each held to 30 steps a second, fell on different frames and kept
 * the screen drawing at close to the display's full rate, the cause of "Cread isn't responding".
 *
 * A running Reanimated animation tells everything that reads its value on every display frame, even
 * when the value has not changed, so the stepped animation runs on a `driver` of its own and one
 * mapper copies it to the clock only when the step moves on: what reads the clock wakes 30 times a
 * second, not 90 or 120.
 */
import { useEffect } from 'react';
import { cancelAnimation, makeMutable, startMapper, stopMapper, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { MOTION_STEP_MS } from '@/engines/spookyMotion';

/** One run of the clock before it starts again from 0: an hour. */
export const CLOCK_CYCLE_MS = 60 * 60 * 1000;
const STEPS = Math.round(CLOCK_CYCLE_MS / MOTION_STEP_MS);

function heldStep(t: number): number {
  'worklet';
  return Math.floor(t * STEPS) / STEPS;
}

const driver: SharedValue<number> = makeMutable(0);
const clock: SharedValue<number> = makeMutable(0);
let users = 0;
let mapper: number | null = null;

function start(): void {
  driver.set(0);
  clock.set(0);
  driver.set(withRepeat(withTiming(CLOCK_CYCLE_MS, { duration: CLOCK_CYCLE_MS, easing: heldStep }), -1, false));
  mapper = startMapper(
    () => {
      'worklet';
      const now = driver.get();
      if (clock.get() !== now) clock.set(now);
    },
    [driver],
    // its outputs order the mappers: what reads the clock runs after it in the same frame
    [clock as unknown as SharedValue],
  );
}

function stop(): void {
  cancelAnimation(driver);
  if (mapper !== null) stopMapper(mapper);
  mapper = null;
}

/** How many mounted callers keep the clock running (for tests). */
export function motionClockUsers(): number {
  return users;
}

/** The motion clock, running while any `active` caller is mounted. */
export function useMotionClock(active: boolean): SharedValue<number> {
  useEffect(() => {
    if (!active) return;
    users += 1;
    if (users === 1) start();
    return () => {
      users -= 1;
      if (users === 0) stop();
    };
  }, [active]);
  return clock;
}
