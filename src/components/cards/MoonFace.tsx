/**
 * `MoonFace`: the Goal_Ring under the Spooky_Theme, a moon that turns to blood as the day's goal is
 * read (68.1): `moon(p)` of spooky.js (`spookyArt.moon`), placed and lit as spooky.css places it:
 *
 *   .moon { position: absolute; inset: -2px; width: calc(100% + 4px); height: calc(100% + 4px);
 *           filter: drop-shadow(0 0 7px rgba(214,70,40,.55)) }
 *   .spooky .live .moon { animation: moonglow 6s steps(10) infinite alternate }
 *   @keyframes moonglow { to { filter: drop-shadow(0 0 13px rgba(214,70,40,.8)) } }
 *
 * The moon is a disc, so its drop shadow is the glow of a round box behind it. The `moonglow` swell
 * fades from the first glow to the second in ten steps and back (71.6), while the screen is in focus
 * and the Motion_Policy is off.
 */
import { useIsFocused } from 'expo-router';
import { memo, useEffect, useId, useMemo } from 'react';
import { StyleSheet, View, type BoxShadowValue } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { moon } from '@/engines/spookyArt';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/**
 * A `drop-shadow()` blur is the Gaussian's standard deviation; a `box-shadow` blur radius is twice
 * it, so the glow's box-shadow blur is twice the drop shadow's.
 */
const DROP_TO_BOX_BLUR = 2;
/** `.moon { filter: drop-shadow(0 0 7px rgba(214,70,40,.55)) }`. */
const GLOW_REST: readonly BoxShadowValue[] = [
  { offsetX: 0, offsetY: 0, blurRadius: 7 * DROP_TO_BOX_BLUR, color: 'rgba(214,70,40,0.55)' },
];
/** `@keyframes moonglow { to { filter: drop-shadow(0 0 13px rgba(214,70,40,.8)) } }`. */
const GLOW_FULL: readonly BoxShadowValue[] = [
  { offsetX: 0, offsetY: 0, blurRadius: 13 * DROP_TO_BOX_BLUR, color: 'rgba(214,70,40,0.8)' },
];
/** `moonglow 6s steps(10)`. */
export const MOONGLOW_MS = 6000;
const MOONGLOW_STEPS = 10;

/** `steps(10)` (jump-end) of a 0 to 1 progress. */
export function moonglowStep(t: number): number {
  'worklet';
  return Math.min(1, Math.floor(t * MOONGLOW_STEPS) / MOONGLOW_STEPS);
}

export interface MoonFaceProps {
  /** Share of the goal read, 0 to 100. */
  readonly pct: number;
  /** The ring's side in pt (`.ring` 52). */
  readonly size: number;
}

export const MoonFace = memo(function MoonFace({ pct, size }: MoonFaceProps) {
  const s = useTokens().size;
  const calm = useMotionPolicy();
  const focused = useIsFocused();
  const prefix = `moon${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const art = useMemo(() => moon(Math.min(1, Math.max(0, pct / 100)), prefix), [pct, prefix]);
  const side = size - s.moonLeft - s.moonRight;
  const [, , vb] = art.viewBox.split(' ').map(Number);
  const disc = (side * art.radius * 2) / vb;
  const glowing = focused && !calm;

  const swell = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(swell);
    swell.set(0);
    if (glowing) swell.set(withRepeat(withTiming(1, { duration: MOONGLOW_MS, easing: moonglowStep }), -1, true));
    return () => cancelAnimation(swell);
  }, [glowing, swell]);
  const rest = useAnimatedStyle(() => ({ opacity: 1 - swell.get() }));
  const full = useAnimatedStyle(() => ({ opacity: swell.get() }));

  const g = art.gradient;
  const glowBox = { left: (side - disc) / 2, top: (side - disc) / 2, width: disc, height: disc, borderRadius: disc / 2 };

  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      pointerEvents="none"
      testID="moon"
      style={[styles.moon, { top: s.moonTop, left: s.moonLeft, width: side, height: side }]}
    >
      <Animated.View style={[styles.abs, glowBox, { boxShadow: [...GLOW_REST] }, rest]} />
      <Animated.View style={[styles.abs, glowBox, { boxShadow: [...GLOW_FULL] }, full]} />
      <Svg width={side} height={side} viewBox={art.viewBox}>
        <Defs>
          <RadialGradient id={g.id} cx={g.cx} cy={g.cy} r={g.r}>
            {g.stops.map((stop) => (
              <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </RadialGradient>
          <ClipPath id={art.clipId}>
            <Circle r={art.radius} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${art.clipId})`}>
          <Circle r={art.radius} fill={`url(#${g.id})`} />
          {art.craters.map(({ pit, rim }) => (
            <G key={`${pit.cx},${pit.cy}`}>
              <Circle cx={pit.cx} cy={pit.cy} r={pit.r} fill={pit.fill} opacity={pit.opacity} />
              <Circle cx={rim.cx} cy={rim.cy} r={rim.r} fill={rim.fill} opacity={rim.opacity} />
            </G>
          ))}
          <Path
            testID="moon-shadow"
            d={art.shadow.d}
            fillRule={art.shadow.fillRule}
            fill={art.shadow.fill}
            opacity={art.shadow.opacity}
          />
        </G>
        <Circle
          r={art.radius}
          fill="none"
          stroke={art.rim.stroke}
          strokeOpacity={art.rim.strokeOpacity}
          strokeWidth={art.rim.strokeWidth}
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  moon: { position: 'absolute' },
  abs: { position: 'absolute' },
});
