/**
 * One object dropped onto a Shelf_Screen plank (`.bookcase.full .niche>*`, app.css:564-568): it falls
 * 14 pt and fades in over 0.42 s on `cubic-bezier(.2,.8,.3,1)`, `delay` after the shelf is dealt
 * (32.9). Under the Motion_Policy it stands in place at once. Its box is what the Spooky_Layer
 * measures when a new deal raises dust (67.13).
 */
import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { EffectTarget } from '@/components/spooky/spookyEffects';
import { SHELVE_DROP, SHELVE_EASE, SHELVE_MS } from '@/engines/shelfView';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

const EASE = Easing.bezier(...SHELVE_EASE);

export interface ShelvedProps {
  readonly delay: number;
  /** Receives the box on mount and `null` on unmount. */
  readonly target?: (node: EffectTarget | null) => void;
  readonly children: ReactNode;
}

export const Shelved = memo(function Shelved({ delay, target, children }: ShelvedProps) {
  const calm = useMotionPolicy();
  const progress = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    progress.set(calm ? 1 : withDelay(delay, withTiming(1, { duration: SHELVE_MS, easing: EASE })));
  }, [calm, delay, progress]);
  const fall = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: SHELVE_DROP * (1 - progress.value) }],
  }));
  return (
    <Animated.View ref={target} style={[styles.item, fall]}>
      {children}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // .spine, .faceout, .pile { flex: none }
  item: { flexGrow: 0, flexShrink: 0 },
});
