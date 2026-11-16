/**
 * The candle flame (`.candle .flame`), app.css:438-443, spooky.css:152 (12.1, 12.5, 12.6).
 *
 *   .candle .flame{width:18px;height:32px;margin-left:-9px;border-radius:50%/62% 62% 38% 38%;
 *                  background:radial-gradient(ellipse at 50% 78%,#fff6d6 0 18%,#ffc35c 42%,#e2702f 78%);
 *                  box-shadow:0 0 22px 8px rgba(226,112,47,.5),0 0 70px 26px rgba(226,112,47,.22);
 *                  transform-origin:50% 100%;animation:flick 3.2s ease-in-out infinite}
 *
 * The body is an SVG egg with the exact elliptical corners; the glow is the shadow token on a view of
 * the same box. The flick runs on the UI thread while the screen is focused and the Motion_Policy is
 * off; under the Motion_Policy the flame stands upright at scale 1. While its `CandleGutter` box
 * gutters it (68.6), the flame plays `gutter` (0.18 s, alternating) in place of `flick`.
 */
import { useIsFocused } from 'expo-router';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { useCandleGutter } from './CandleGutter';
import { cornerRadii, roundRectPath, type RadiusPercents } from './cssShapes';
import { CALM_FLAME, FLICK_MS, flickPose, GUTTER_MS, gutterPose } from './flick';
import { RadialPaint } from './RadialPaint';

/** `border-radius:50%/62% 62% 38% 38%`. */
const FLAME_RADIUS_X: RadiusPercents = [50, 50, 50, 50];
const FLAME_RADIUS_Y: RadiusPercents = [62, 62, 38, 38];

export const CandleFlame = memo(function CandleFlame({ bottom }: { readonly bottom: number }) {
  const { size, shadow, gradient } = useTokens();
  const calm = useMotionPolicy();
  const focused = useIsFocused();
  const gutter = useCandleGutter() && !calm;
  const phase = useSharedValue(0);
  const w = size.candleFlameWidth;
  const h = size.candleFlameHeight;
  const corners = cornerRadii(w, h, FLAME_RADIUS_X, FLAME_RADIUS_Y);

  useEffect(() => {
    cancelAnimation(phase);
    if (calm || !focused) return;
    phase.value = 0;
    phase.value = gutter
      ? withRepeat(withTiming(1, { duration: GUTTER_MS, easing: Easing.linear }), -1, true)
      : withRepeat(withTiming(1, { duration: FLICK_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [calm, focused, gutter, phase]);

  const flick = useAnimatedStyle(() => {
    if (gutter && !calm) {
      const g = gutterPose(phase.value);
      return { opacity: g.opacity, transform: [{ scaleX: g.scaleX }, { scaleY: g.scaleY }, { rotate: `${g.rotate}deg` }] };
    }
    const pose = calm ? CALM_FLAME : flickPose(phase.value);
    return { opacity: 1, transform: [{ scaleX: pose.scaleX }, { scaleY: pose.scaleY }, { rotate: `${pose.rotate}deg` }] };
  });

  return (
    <Animated.View
      testID="candle-flame"
      pointerEvents="none"
      style={[styles.flame, { bottom, width: w, height: h, marginLeft: size.candleFlameMarginLeft }, flick]}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            borderTopLeftRadius: (corners.tl.x + corners.tl.y) / 2,
            borderTopRightRadius: (corners.tr.x + corners.tr.y) / 2,
            borderBottomRightRadius: (corners.br.x + corners.br.y) / 2,
            borderBottomLeftRadius: (corners.bl.x + corners.bl.y) / 2,
            boxShadow: [...shadow.candleFlame],
          },
        ]}
      />
      <RadialPaint width={w} height={h} d={roundRectPath(w, h, corners)} layers={gradient.candleFlame} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // left: 50%; transform-origin: 50% 100%
  flame: { position: 'absolute', left: '50%', transformOrigin: '50% 100%' },
});
