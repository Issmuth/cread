/**
 * `FlowTexture`: the streaks in a blood column's plain look (8.9):
 *
 *   .spooky .bar i, .spooky .groove .fill { background: var(--flow) 0 50%/140px 100% repeat-x, ... }
 *   .spooky .live .bar i, .spooky .live .groove .fill { animation: bloodflow 2.4s linear infinite }
 *   @keyframes bloodflow { to { background-position: 140px 50%, 0 0 } }
 *
 * The 140 pt tile is stretched to the column's height and repeated across it. The flow is a
 * translation of the row of tiles by one tile (71.6), run only while `moving`.
 */
import { memo, useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { tileSource } from '@/components/shelf/TextureFill';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

/** `140px` of `background-size`. */
export const FLOW_TILE = 140;
/** `bloodflow 2.4s`. */
export const FLOW_MS = 2400;

export interface FlowTextureProps {
  /** The column's width in pt. */
  readonly width: number;
  /** The screen is in focus and the Motion_Policy is off. */
  readonly moving: boolean;
}

export const FlowTexture = memo(function FlowTexture({ width, moving }: FlowTextureProps) {
  const shift = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(shift);
    shift.set(0);
    if (moving) shift.set(withRepeat(withTiming(1, { duration: FLOW_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shift);
  }, [moving, shift]);
  // one tile to the left of the column's start, so the row covers the column through the whole slide
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (shift.get() - 1) * FLOW_TILE }] }));
  const tiles = Math.max(0, Math.ceil(width / FLOW_TILE)) + 1;
  const source = tileSource('flow');

  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={styles.clip}>
      <Animated.View style={[styles.row, slide]} testID="flow-texture">
        {Array.from({ length: tiles }, (_, i) => (
          <Image key={i} source={source} resizeMode="stretch" style={styles.tile} />
        ))}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  row: { position: 'absolute', top: 0, bottom: 0, left: 0, flexDirection: 'row' },
  tile: { width: FLOW_TILE, height: '100%' },
});
