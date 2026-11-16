/**
 * The line focus band (`.focus`, app.css:187-192; 42.5): the paper's veil over the text above and
 * below a band three lines tall, with the 4 pt `ember` bar at its left (`.focus::after`, left 14 pt).
 * It fades over 0.2 s when the aid is turned on or off (instantly under the Motion_Policy) and never
 * takes touches (`pointer-events: none`); the Reader_Screen moves it from its own page gesture.
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** `.focus { transition: opacity .2s }`. */
const FADE_MS = 200;

export interface FocusVeilProps {
  readonly visible: boolean;
  /** Top of the band in the veil's box. */
  readonly top: number;
  readonly height: number;
  readonly veil: string;
}

export const FocusVeil = memo(function FocusVeil({ visible, top, height, veil }: FocusVeilProps) {
  const { colour, size } = useTokens();
  const calm = useMotionPolicy();
  const shown = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    shown.set(calm ? (visible ? 1 : 0) : withTiming(visible ? 1 : 0, { duration: FADE_MS }));
  }, [visible, calm, shown]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <Animated.View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, fade]}>
      <View style={[styles.veil, { top: 0, height: Math.max(0, top), backgroundColor: veil }]} />
      <View style={[styles.veil, { top: top + height, bottom: 0, backgroundColor: veil }]} />
      <View
        style={[
          styles.bar,
          {
            top,
            height,
            left: size.focusAfterLeft,
            width: size.focusAfterWidth,
            borderRadius: size.focusAfterBorderRadius,
            backgroundColor: colour.focusAfterBackground,
          },
        ]}
      />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  veil: { position: 'absolute', left: 0, right: 0 },
  bar: { position: 'absolute' },
});
