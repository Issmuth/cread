/**
 * `.spooky .phone.struck` (spooky.css:175-178, Requirement 43.8): on a wrong answer after dark, a
 * pale flash over the whole screen (`lightning .7s linear forwards`) and a sideways jolt of the stage
 * (`jolt .45s linear`). Both are opacity and transform keyframes run on the UI thread, and neither
 * plays under the Motion_Policy or by day. A new strike starts both again from their first frame.
 */
import { useCallback } from 'react';
import { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { JOLT, JOLT_MS, keyframeSteps, LIGHTNING, LIGHTNING_MS, type Keyframe } from '@/engines/seance';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

const LIGHTNING_STEPS = keyframeSteps(LIGHTNING, LIGHTNING_MS);
const JOLT_STEPS = keyframeSteps(JOLT, JOLT_MS);

function sequence(steps: readonly { value: number; ms: number }[]) {
  const [first, ...rest] = steps.map(({ value, ms }) => withTiming(value, { duration: ms, easing: Easing.linear }));
  return rest.length === 0 ? first : withSequence(first, ...rest);
}

const startOf = (frames: readonly Keyframe[]): number => frames[0][1];

export function useStrike() {
  const { name } = useTheme();
  const calm = useMotionPolicy();
  const flash = useSharedValue(0);
  const shift = useSharedValue(0);

  const strike = useCallback(() => {
    if (name !== 'spooky' || calm) return;
    cancelAnimation(flash);
    cancelAnimation(shift);
    flash.set(startOf(LIGHTNING));
    flash.set(sequence(LIGHTNING_STEPS));
    shift.set(startOf(JOLT));
    shift.set(sequence(JOLT_STEPS));
  }, [name, calm, flash, shift]);

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const joltStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));
  return { strike, flashStyle, joltStyle };
}
