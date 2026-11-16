/**
 * The big Stamp's thump on the Swap_Done_Screen (11.6, 11.7):
 *
 *   .xslip.struck .stamp.big{animation:thump .34s 2.3s cubic-bezier(.3,1.5,.5,1) backwards}
 *   @keyframes thump{from{opacity:0;scale:2.6}}
 *
 * One progress value runs 0 to 1 on the curve; scale goes 2.6 to 1 and opacity 0 to the Stamp's 0.88
 * (clamped to 0..1 where the curve overshoots, as a browser clamps opacity). During the delay the
 * Stamp holds the `from` frame (`backwards`). The thump plays on mount and again whenever `trigger`
 * changes, after the `delayMs` given at that moment (2300 on open for 59.6, 0 when the text changes
 * for 59.11). Under the Motion_Policy the Stamp is drawn at rest in every frame.
 */
import { useEffect } from 'react';
import { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

/** `.stamp{opacity:.88}`. */
export const STAMP_OPACITY = 0.88;
/** `thump .34s`. */
export const THUMP_MS = 340;
/** `scale: 2.6` in the `from` keyframe. */
export const THUMP_FROM_SCALE = 2.6;
/** `cubic-bezier(.3,1.5,.5,1)`. */
export const THUMP_BEZIER = [0.3, 1.5, 0.5, 1] as const;
/** `2.3s` delay on opening the Swap_Done_Screen (59.6). */
export const THUMP_OPEN_DELAY_MS = 2300;

const THUMP_EASE = Easing.bezier(...THUMP_BEZIER);

export interface StampThump {
  /** A new value replays the thump (59.11: the Stamp's text). */
  readonly trigger: string | number;
  readonly delayMs: number;
}

export function thumpFrame(progress: number): { scale: number; opacity: number } {
  'worklet';
  const scale = THUMP_FROM_SCALE + (1 - THUMP_FROM_SCALE) * progress;
  const opacity = Math.min(1, Math.max(0, STAMP_OPACITY * progress));
  return { scale, opacity };
}

/** Animated `opacity` and `scale` for a thumping Stamp; the rotation stays with the Stamp. */
export function useStampThump(thump: StampThump, calm: boolean) {
  const progress = useSharedValue(calm ? 1 : 0);
  const { trigger, delayMs } = thump;

  useEffect(() => {
    if (calm) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(delayMs, withTiming(1, { duration: THUMP_MS, easing: THUMP_EASE }));
    // `delayMs` is read when the trigger changes, not followed on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger, calm, progress]);

  return useAnimatedStyle(() => {
    const frame = thumpFrame(progress.value);
    return { opacity: frame.opacity, transform: [{ scale: frame.scale }] };
  });
}
