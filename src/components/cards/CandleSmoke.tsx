/**
 * `CandleSmoke`: the three puffs over a Candle under the Spooky_Theme (68.6), spooky.css:
 *
 *   .smoke { position: absolute; left: 50%; bottom: calc(var(--left,60)*1% + 38px); width: 6px; height: 6px;
 *            margin-left: -3px; border-radius: 50%; background: rgba(206,200,188,.5); filter: blur(3px); opacity: 0 }
 *   .spooky .live .smoke { animation: smoke 4.2s ease-out infinite }
 *   .smoke.s2 { animation-delay: -1.4s }  .smoke.s3 { animation-delay: -2.8s }
 *   @keyframes smoke { 0% { transform: translate(0,0) scale(.8); opacity: 0 } 15% { opacity: .5 }
 *                      100% { transform: translate(14px,-78px) scale(4.6); opacity: 0 } }
 *
 * The blur is an SVG Gaussian blur of the puff. One clock drives the three puffs, a third of a cycle
 * apart. The puffs show only while the screen is in focus and the Motion_Policy is off.
 */
import { useIsFocused } from 'expo-router';
import { memo, useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, FeGaussianBlur, Filter } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { cubicBezier } from './flick';

/** `smoke 4.2s`. */
export const SMOKE_MS = 4200;
/** `.smoke { bottom: calc(var(--left)*1% + 38px) }`. */
export const SMOKE_LIFT = 38;
/** `animation-delay` of `.smoke`, `.s2` and `.s3`, as shares of the cycle. */
const DELAYS = [0, 1400 / SMOKE_MS, 2800 / SMOKE_MS] as const;
/** `filter: blur(3px)`. */
const BLUR = 3;
/** Room round the 6 pt puff for its blur (three deviations each side). */
const ROOM = BLUR * 3;

export interface SmokePose {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly opacity: number;
}

/** CSS `ease-out` over one keyframe interval. */
function easeOut(t: number): number {
  'worklet';
  return cubicBezier(0, 0, 0.58, 1, t);
}

/**
 * A puff at `phase` in [0, 1) of its cycle. Each property keeps its own keyframes: the transform
 * runs 0 % to 100 %, the opacity 0 % to 15 % to 100 %, each interval eased out.
 */
export function smokePose(phase: number): SmokePose {
  'worklet';
  const p = ((phase % 1) + 1) % 1;
  const e = easeOut(p);
  const opacity = p < 0.15 ? 0.5 * easeOut(p / 0.15) : 0.5 * (1 - easeOut((p - 0.15) / 0.85));
  return { x: 14 * e, y: -78 * e, scale: 0.8 + (4.6 - 0.8) * e, opacity };
}

const Puff = memo(function Puff({ clock, delay, fill }: { clock: SharedValue<number>; delay: number; fill: string }) {
  const id = `smoke${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const style = useAnimatedStyle(() => {
    const pose = smokePose(clock.get() + delay);
    return { opacity: pose.opacity, transform: [{ translateX: pose.x }, { translateY: pose.y }, { scale: pose.scale }] };
  });
  const box = 6 + ROOM * 2;
  return (
    <Animated.View testID="candle-smoke" style={[styles.puff, style]}>
      <Svg width={box} height={box} style={[styles.blur, { left: -ROOM, top: -ROOM }]}>
        <Defs>
          <Filter id={id} x="-200%" y="-200%" width="500%" height="500%">
            <FeGaussianBlur stdDeviation={BLUR} />
          </Filter>
        </Defs>
        <Circle cx={box / 2} cy={box / 2} r={3} fill={fill} filter={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
});

export interface CandleSmokeProps {
  /** The wax column's height in pt. */
  readonly waxHeight: number;
}

export const CandleSmoke = memo(function CandleSmoke({ waxHeight }: CandleSmokeProps) {
  const { size, colour } = useTokens();
  const calm = useMotionPolicy();
  const focused = useIsFocused();
  const clock = useSharedValue(0);
  const live = focused && !calm;

  useEffect(() => {
    cancelAnimation(clock);
    clock.set(0);
    if (live) clock.set(withRepeat(withTiming(1, { duration: SMOKE_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(clock);
  }, [live, clock]);

  if (!live) return null;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      pointerEvents="none"
      testID="candle-smokes"
      style={[
        styles.anchor,
        { bottom: waxHeight + SMOKE_LIFT, width: size.smokeWidth, height: size.smokeHeight, marginLeft: size.smokeMarginLeft },
      ]}
    >
      {DELAYS.map((delay) => (
        <Puff key={delay} clock={clock} delay={delay} fill={colour.smokeBackground} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  // .smoke { position: absolute; left: 50% }
  anchor: { position: 'absolute', left: '50%' },
  puff: { ...StyleSheet.absoluteFill },
  blur: { position: 'absolute', overflow: 'visible' },
});
