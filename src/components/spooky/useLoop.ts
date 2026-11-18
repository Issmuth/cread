/**
 * `useLoop`: an endless animation's progress, 0 to 1, read from the motion clock.
 *
 * Every looping effect (fog, dust, webs, spiders, candle flames, the moon, the blood's streaks) used
 * to run its own smooth `withRepeat` at the display's full rate (90 or 120 Hz on many phones), so the
 * screen was drawn again on nearly every frame and the main thread stayed busy until Android reported
 * the app as not responding. Each loop is now a function of the one motion clock, which moves about
 * 30 times a second, so all loops change on the same frames and nothing is drawn between them; a
 * stepped easing (the moon's `steps(10)`) changes its loop only at its own steps (70.8). The loop
 * runs only while `active`; otherwise the progress rests at 0.
 */
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { useMotionClock } from './motionClock';

export interface LoopOptions {
  /** The loop runs (the effect's screen is live). */
  readonly active: boolean;
  /** One pass, 0 to 1, in ms. */
  readonly duration: number;
  /** `alternate`: each pass runs back from 1 to 0 after running to 1. */
  readonly reverse?: boolean;
  /** A worklet easing of each pass, linear when not given. */
  readonly easing?: (t: number) => number;
}

/** The progress of a loop at clock time `now` (ms). */
export function loopAt(now: number, duration: number, reverse: boolean, easing?: (t: number) => number): number {
  'worklet';
  const span = reverse ? 2 * duration : duration;
  let t = (now % span) / duration;
  if (t > 1) t = 2 - t;
  return easing === undefined ? t : easing(t);
}

export function useLoop({ active, duration, reverse = false, easing }: LoopOptions): SharedValue<number> {
  const clock = useMotionClock(active);
  return useDerivedValue(() => (active ? loopAt(clock.get(), duration, reverse, easing) : 0));
}
