/**
 * A spider's legs (`stride()` in design/spooky.js): `stride(seconds, fast)` sets the legs stepping at
 * the gait (0.3 s, or 0.1 s when fast) for `seconds`, then stands them still. The gait runs on the UI
 * thread as a Reanimated loop; only its start and stop come from JS.
 *
 *   const stride = (sp, sec, fast) => { sp.classList.add('walk'); sp.classList.toggle('fast', !!fast);
 *     clearTimeout(sp._w); sp._w = setTimeout(() => sp.classList.remove('walk', 'fast'), sec * 1000); };
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { cancelAnimation, Easing, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { FAST_GAIT_MS, GAIT_MS } from '@/engines/spiders';
import { SWAY_EASING } from '@/engines/spookyMotion';

import type { SpiderGaitValues } from './SpiderSvg';

/** `ease-in-out`. */
const gaitEasing = Easing.bezier(...SWAY_EASING);

export interface SpiderGait extends SpiderGaitValues {
  stride(seconds: number, fast: boolean): void;
  /** Stands the legs still at once. */
  halt(): void;
}

export function useSpiderGait(): SpiderGait {
  const walk = useSharedValue(0);
  const gait = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pace = useRef(0);

  const halt = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    pace.current = 0;
    cancelAnimation(gait);
    gait.set(0);
    walk.set(0);
  }, [gait, walk]);

  const stride = useCallback(
    (seconds: number, fast: boolean) => {
      const ms = fast ? FAST_GAIT_MS : GAIT_MS;
      if (pace.current !== ms) {
        pace.current = ms;
        gait.set(0);
        gait.set(withRepeat(withTiming(1, { duration: ms, easing: gaitEasing }), -1, true));
      }
      walk.set(1);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(halt, seconds * 1000);
    },
    [gait, walk, halt],
  );

  useEffect(() => halt, [halt]);

  return useMemo(() => ({ walk, gait, stride, halt }), [walk, gait, stride, halt]);
}
