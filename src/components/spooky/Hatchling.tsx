/**
 * One hatchling scurrying away (`.hatch`, 67.14): the `hatch` spider at zoom 1.5, legs stepping fast
 * the whole way, turned to face where it runs.
 *
 *   .hatch{position:absolute;animation:scurry var(--d,1.2s) cubic-bezier(.25,.6,.4,1) forwards}
 *   .hatch .spdr{transform:rotate(var(--r))}
 *
 * The run is one shared value going 0 to 1 in linear time after the delay (−1 before it); the pose
 * worklet applies the scurry keyframes and their timing function.
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { SPIDER_ZOOM } from '@/engines/spiders';
import { scurryPose, type HatchlingPlan } from '@/engines/spookyEffects';
import { spider } from '@/engines/spookyArt';

import { SpiderSvg } from './SpiderSvg';
import { useSpiderGait } from './useSpiderGait';

const ART = spider('hatch', SPIDER_ZOOM.hatch);

export const Hatchling = memo(function Hatchling({ plan }: { readonly plan: HatchlingPlan }) {
  const { left, top, dx, dy, rotate, seconds, delay } = plan;
  const run = useSharedValue(-1);
  const gait = useSpiderGait();

  useEffect(() => {
    // `walk fast` from the start, until the hatchling is taken away
    gait.stride(delay + seconds, true);
    run.value = withDelay(delay * 1000, withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: seconds * 1000, easing: Easing.linear })));
    return () => cancelAnimation(run);
  }, [run, gait, delay, seconds]);

  const scurry = useAnimatedStyle(() => {
    const pose = scurryPose(run.value, dx, dy);
    return { opacity: pose.opacity, transform: [{ translateX: pose.x }, { translateY: pose.y }] };
  });

  return (
    <Animated.View testID="spooky-hatchling" pointerEvents="none" style={[styles.hatch, { left, top }, scurry]}>
      <View style={{ transform: [{ rotate: `${rotate}deg` }] }}>
        <SpiderSvg art={ART} zoom={SPIDER_ZOOM.hatch} walk={gait.walk} gait={gait.gait} />
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  hatch: { position: 'absolute' },
});
