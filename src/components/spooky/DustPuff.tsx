/**
 * One puff of dust rising from a book (`.puff`, 67.14).
 *
 *   .puff{width:5px;height:5px;border-radius:50%;background:rgba(222,212,196,.3);filter:blur(2px);
 *         animation:puff var(--d,1.4s) ease-out forwards}
 *   @keyframes puff{from{transform:translate(0,0) scale(.6);opacity:.7}to{transform:translate(var(--dx),var(--dy)) scale(2.4);opacity:0}}
 *
 * The blurred dot is an SVG circle under a Gaussian blur, on a box wide enough for the blur's three
 * standard deviations, centred where the 5 × 5 puff is; it moves, grows and fades as transforms
 * and opacity on the UI thread.
 */
import { memo, useEffect, useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, FeGaussianBlur, Filter } from 'react-native-svg';

import { PUFF_EASE, puffPose, type PuffPlan } from '@/engines/spookyEffects';
import { PUFF_BLUR } from '@/theme/spookyFilters';
import { useTokens } from '@/theme/ThemeProvider';

const puffEasing = Easing.bezier(...PUFF_EASE);
/** Room for three standard deviations of the blur on each side. */
const BLEED = 3 * PUFF_BLUR;

export const DustPuff = memo(function DustPuff({ plan }: { readonly plan: PuffPlan }) {
  const { colour, size } = useTokens();
  const filter = `puff${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { left, top, dx, dy, seconds } = plan;
  const rise = useSharedValue(0);
  const w = size.puffWidth;
  const h = size.puffHeight;
  const boxW = w + 2 * BLEED;
  const boxH = h + 2 * BLEED;

  useEffect(() => {
    rise.value = withTiming(1, { duration: seconds * 1000, easing: puffEasing });
    return () => cancelAnimation(rise);
  }, [rise, seconds]);

  const drift = useAnimatedStyle(() => {
    const pose = puffPose(rise.value, dx, dy);
    return { opacity: pose.opacity, transform: [{ translateX: pose.x }, { translateY: pose.y }, { scale: pose.scale }] };
  });

  return (
    <Animated.View
      testID="spooky-puff"
      pointerEvents="none"
      style={[styles.puff, { left: left - BLEED, top: top - BLEED, width: boxW, height: boxH }, drift]}
    >
      <Svg width={boxW} height={boxH}>
        <Defs>
          {/* A region past the box's edges, since CSS `filter: blur()` is not clipped to the puff. */}
          <Filter id={filter} x="-150%" y="-150%" width="400%" height="400%">
            <FeGaussianBlur stdDeviation={PUFF_BLUR} />
          </Filter>
        </Defs>
        <Circle cx={boxW / 2} cy={boxH / 2} r={w / 2} fill={colour.puffBackground} filter={`url(#${filter})`} />
      </Svg>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  puff: { position: 'absolute' },
});
