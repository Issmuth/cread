/**
 * Press feedback of the shelf objects' `:active` rules, at their own transitions:
 * - `a.spine:active`, `.faceout:active` lift by 5 pt over `transition: transform .18s cubic-bezier(.3,1.4,.5,1)`;
 * - `.drawer:active` scales to 1.01 over `transition: transform .16s` (CSS `ease`) (13.8).
 * `progress` runs 0 → 1 while the finger is down and back on release, in a shared value, so a press
 * renders nothing in React and only the transform changes (71.6). Under the Motion_Policy it is instant (71.1).
 */
import { useCallback } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { CSS_EASE } from '@/components/controls/usePressFeedback';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** An easing as `Easing.bezier` returns it. */
type Ease = typeof CSS_EASE;

/** `.spine`, `.faceout`: `transition: transform .18s cubic-bezier(.3,1.4,.5,1)`. */
export const LIFT_MS = 180;
export const LIFT_EASE: Ease = Easing.bezier(0.3, 1.4, 0.5, 1);
/** `.drawer`: `transition: transform .16s`. */
export const DRAWER_MS = 160;
export const DRAWER_EASE: Ease = CSS_EASE;

export interface PressTween {
  readonly progress: SharedValue<number>;
  readonly onPressIn: () => void;
  readonly onPressOut: () => void;
}

export function usePressTween(durationMs: number, easing: Ease, enabled = true): PressTween {
  const calm = useMotionPolicy();
  const progress = useSharedValue(0);
  const duration = calm ? 0 : durationMs;
  const onPressIn = useCallback(() => {
    if (enabled) progress.set(withTiming(1, { duration, easing }));
  }, [enabled, duration, easing, progress]);
  const onPressOut = useCallback(() => {
    progress.set(withTiming(0, { duration, easing }));
  }, [duration, easing, progress]);
  return { progress, onPressIn, onPressOut };
}
