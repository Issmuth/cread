/**
 * The candle flame (`.candle .flame`), app.css:438-443, spooky.css:152 (12.1, 12.5, 12.6).
 *
 *   .candle .flame{width:18px;height:32px;margin-left:-9px;border-radius:50%/62% 62% 38% 38%;
 *                  background:radial-gradient(ellipse at 50% 78%,#fff6d6 0 18%,#ffc35c 42%,#e2702f 78%);
 *                  box-shadow:0 0 22px 8px rgba(226,112,47,.5),0 0 70px 26px rgba(226,112,47,.22);
 *                  transform-origin:50% 100%;animation:flick 3.2s ease-in-out infinite}
 *
 * The body is an SVG egg with the exact elliptical corners. The glow is the shadow token on a capsule
 * GLOW_INSET pt inside the flame's box, its spread widened by as much: an outer shadow leaves its own
 * box unpainted, and a box with the egg's corners averaged to circles stood out past the egg at its
 * shoulders, a sliver of neither flame nor glow that showed the dark behind the candle. The flick runs on the UI thread while the screen is focused and the Motion_Policy is
 * off; under the Motion_Policy the flame stands upright at scale 1. While its `CandleGutter` box
 * gutters it (68.6), the flame plays `gutter` (0.18 s, alternating) in place of `flick`.
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useLoop } from '@/components/spooky/useLoop';

import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { useCandleGutter } from './CandleGutter';
import { cornerRadii, roundRectPath, type RadiusPercents } from './cssShapes';
import { CALM_FLAME, FLICK_MS, flickPose, GUTTER_MS, gutterPose } from './flick';
import { RadialPaint } from './RadialPaint';

/** `border-radius:50%/62% 62% 38% 38%`. */
const FLAME_RADIUS_X: RadiusPercents = [50, 50, 50, 50];
const FLAME_RADIUS_Y: RadiusPercents = [62, 62, 38, 38];
/** How far inside the flame's box the glow's capsule sits; it then lies within the egg everywhere. */
const GLOW_INSET = 2;

export const CandleFlame = memo(function CandleFlame({ bottom }: { readonly bottom: number }) {
  const { size, shadow, gradient } = useTokens();
  const calm = useMotionPolicy();
  const focused = useScreenFocused();
  const gutter = useCandleGutter() && !calm;
  // gutter: `gutter .18s linear infinite alternate`; flick: `flick 3.2s ease-in-out infinite`
  const phase = useLoop({ active: !calm && focused, duration: gutter ? GUTTER_MS : FLICK_MS, reverse: gutter });
  const w = size.candleFlameWidth;
  const h = size.candleFlameHeight;
  const corners = cornerRadii(w, h, FLAME_RADIUS_X, FLAME_RADIUS_Y);
  const glow = useMemo(
    () => shadow.candleFlame.map((l) => ({ ...l, spreadDistance: Number(l.spreadDistance ?? 0) + GLOW_INSET })),
    [shadow.candleFlame],
  );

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
        style={{
          position: 'absolute',
          top: GLOW_INSET,
          right: GLOW_INSET,
          bottom: GLOW_INSET,
          left: GLOW_INSET,
          borderRadius: w / 2 - GLOW_INSET,
          boxShadow: glow,
        }}
      />
      <RadialPaint width={w} height={h} d={roundRectPath(w, h, corners)} layers={gradient.candleFlame} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // left: 50%; transform-origin: 50% 100%
  flame: { position: 'absolute', left: '50%', transformOrigin: '50% 100%' },
});
