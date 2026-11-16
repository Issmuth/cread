/**
 * Press feedback of the Prototype's `:active` rules (9.2, 9.12).
 *
 * `progress` runs 0 → 1 while the finger is down and back on release, over the 120 ms of the
 * controls' `transition: transform .12s` with CSS's default `ease` curve; `down` flips at once, for
 * properties the Prototype does not transition (the ghost button's fill). Both live in shared values,
 * so a press renders nothing in React. Under the Motion_Policy the change is instant (71.1).
 * A control that is unavailable or disabled passes `enabled: false` and shows no movement (9.9).
 */
import { useCallback } from 'react';
import { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** `transition: transform .12s` on `.btn`, `.btn-sm`, `.icon-btn`, `.seg button`, `.opt`, `.pick-chip`. */
export const PRESS_MS = 120;
/** CSS `ease`. */
export const CSS_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

export interface PressFeedback {
  readonly progress: SharedValue<number>;
  readonly down: SharedValue<number>;
  readonly onPressIn: () => void;
  readonly onPressOut: () => void;
}

export function usePressFeedback(enabled = true): PressFeedback {
  const calm = useMotionPolicy();
  const progress = useSharedValue(0);
  const down = useSharedValue(0);
  const duration = calm ? 0 : PRESS_MS;

  const onPressIn = useCallback(() => {
    if (!enabled) return;
    down.set(1);
    progress.set(withTiming(1, { duration, easing: CSS_EASE }));
  }, [enabled, duration, down, progress]);

  const onPressOut = useCallback(() => {
    down.set(0);
    progress.set(withTiming(0, { duration, easing: CSS_EASE }));
  }, [duration, down, progress]);

  return { progress, down, onPressIn, onPressOut };
}

/** `transform: scale(s)` while down (`.icon-btn`, `.seg button`, `.opt`, `.pick-chip`). */
export function usePressScale(progress: SharedValue<number>, activeScale: number) {
  return useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (activeScale - 1) * progress.value }],
  }));
}

/** Opacity that follows `progress` (`invert` for the resting layer of a cross-fade). */
export function useFade(progress: SharedValue<number>, invert = false) {
  return useAnimatedStyle(() => ({ opacity: invert ? 1 - progress.value : progress.value }));
}
