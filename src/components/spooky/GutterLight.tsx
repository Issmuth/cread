/**
 * The candle or moonlight falling from the top left corner (`.haunt::before`, design/spooky.css):
 *
 *   .haunt::before{content:"";position:absolute;left:-90px;top:-110px;width:380px;height:380px;border-radius:50%;
 *     background:radial-gradient(rgba(255,196,120,.13),rgba(255,160,90,.05) 45%,transparent 68%);opacity:.8}
 *   .spooky .live .haunt::before{animation:gutterlight 5.5s linear infinite}
 *
 * The gradient is drawn once; while `live` only the view's opacity gutters (66.5).
 */
import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { cornerRadii, roundRectPath } from '@/components/cards/cssShapes';
import { RadialPaint } from '@/components/cards/RadialPaint';
import { GUTTER_LIGHT_MS, GUTTER_LIGHT_REST, gutterLightOpacity } from '@/engines/spookyMotion';
import { useTokens } from '@/theme/ThemeProvider';

/** `border-radius: 50%`. */
const ROUND = [50, 50, 50, 50] as const;

export const GutterLight = memo(function GutterLight({ live }: { readonly live: boolean }) {
  const { size, gradient } = useTokens();
  const phase = useSharedValue(0);
  const w = size.hauntBeforeWidth;
  const h = size.hauntBeforeHeight;

  useEffect(() => {
    phase.value = 0;
    if (!live) {
      cancelAnimation(phase);
      return;
    }
    phase.value = withRepeat(withTiming(1, { duration: GUTTER_LIGHT_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [live, phase]);

  const gutter = useAnimatedStyle(() => ({ opacity: live ? gutterLightOpacity(phase.value) : GUTTER_LIGHT_REST }));

  return (
    <Animated.View
      testID="spooky-light"
      pointerEvents="none"
      style={[styles.light, { left: size.hauntBeforeLeft, top: size.hauntBeforeTop, width: w, height: h }, gutter]}
    >
      <RadialPaint width={w} height={h} d={roundRectPath(w, h, cornerRadii(w, h, ROUND, ROUND))} layers={gradient.hauntBefore} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  light: { position: 'absolute' },
});
