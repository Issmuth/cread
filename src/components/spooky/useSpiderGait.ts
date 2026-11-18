/**
 * A spider's legs (`stride()` in design/spooky.js): `stride(seconds, fast)` sets the legs stepping at
 * the gait (0.3 s, or 0.1 s when fast) for `seconds`, then stands them still. The gait is read from
 * the motion clock on the UI thread; only its start and stop come from JS.
 *
 *   const stride = (sp, sec, fast) => { sp.classList.add('walk'); sp.classList.toggle('fast', !!fast);
 *     clearTimeout(sp._w); sp._w = setTimeout(() => sp.classList.remove('walk', 'fast'), sec * 1000); };
 *
 * A spider is an SVG with a drop shadow, drawn again in software on the main thread whenever a leg
 * moves. Swung smoothly at the display's rate, a walking spider took most of the main thread, so the
 * legs step through `GAIT_POSES` poses each way, on the motion clock's steps: the SVG is drawn again
 * only when the pose changes, a dozen times a second at the walking gait.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { cubicBezier } from '@/components/cards/flick';
import { FAST_GAIT_MS, GAIT_MS } from '@/engines/spiders';
import { SWAY_EASING } from '@/engines/spookyMotion';

import { useMotionClock } from './motionClock';
import type { SpiderGaitValues } from './SpiderSvg';
import { loopAt } from './useLoop';

/** The poses a leg takes on its way from one end of the swing to the other, after the first. */
export const GAIT_POSES = 4;

/** `ease-in-out`, held to the gait's poses. */
function gaitPose(t: number): number {
  'worklet';
  return Math.round(cubicBezier(...SWAY_EASING, t) * GAIT_POSES) / GAIT_POSES;
}

export interface SpiderGait extends SpiderGaitValues {
  stride(seconds: number, fast: boolean): void;
  /** Stands the legs still at once. */
  halt(): void;
}

/** The legs of a spider on a screen that is `live` (the clock runs only then). */
export function useSpiderGait(live = true): SpiderGait {
  const walk = useSharedValue(0);
  const pace = useSharedValue(GAIT_MS);
  const clock = useMotionClock(live);
  const gait = useDerivedValue(() => (walk.get() > 0 ? loopAt(clock.get(), pace.get(), true, gaitPose) : 0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const halt = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    walk.set(0);
  }, [walk]);

  const stride = useCallback(
    (seconds: number, fast: boolean) => {
      pace.set(fast ? FAST_GAIT_MS : GAIT_MS);
      walk.set(1);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(halt, seconds * 1000);
    },
    [pace, walk, halt],
  );

  useEffect(() => halt, [halt]);

  return useMemo(() => ({ walk, gait, stride, halt }), [walk, gait, stride, halt]);
}
