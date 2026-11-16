/**
 * The floor fog (`.spooky .phone::before`), the near layer only, as on phones (66.6, 66.12, 8.9):
 *
 *   .spooky .phone::before{content:"";position:absolute;bottom:0;height:48%;pointer-events:none;
 *     background:var(--fog) 0 100%/900px 100% repeat-x;-webkit-mask-image:linear-gradient(transparent,#000 70%);
 *     left:-900px;right:0;opacity:.42}
 *   .spooky .phone.live::before{animation:fog 70s linear infinite}  @keyframes fog{to{transform:translate3d(900px,0,0)}}
 *
 * The baked floor fog image carries the mask in its alpha, so it is drawn with no runtime mask: tiles
 * 900 pt wide, stretched to the layer's height, side by side across a layer one tile wider than the
 * screen. While `live` the layer slides one tile to the right every 70 s, a transform of a picture
 * already drawn.
 */
import { memo, useEffect } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { FOG_HEIGHT_SHARE, FOG_MS, FOG_OPACITY, FOG_TILE, fogShift } from '@/engines/spookyMotion';
import { useTokens } from '@/theme/ThemeProvider';

/** The floor fog image of 8.9: `--fog` at 900 × 320 with its fade baked in, 1x only. */
const FOG = require('../../../assets/textures/fog-floor.png');

export interface FloorFogProps {
  readonly width: number;
  readonly live: boolean;
}

export const FloorFog = memo(function FloorFog({ width, live }: FloorFogProps) {
  const { size } = useTokens();
  const phase = useSharedValue(0);

  useEffect(() => {
    phase.value = 0;
    if (!live) {
      cancelAnimation(phase);
      return;
    }
    phase.value = withRepeat(withTiming(1, { duration: FOG_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [live, phase]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: live ? fogShift(phase.value) : 0 }] }));

  const span = width - size.phoneBeforeLeft - size.phoneBeforeRight;
  const tiles = Array.from({ length: Math.ceil(span / FOG_TILE) }, (_, i) => i);

  return (
    <Animated.View
      testID="spooky-fog"
      pointerEvents="none"
      style={[
        styles.fog,
        {
          left: size.phoneBeforeLeft,
          right: size.phoneBeforeRight,
          bottom: size.phoneBeforeBottom,
          height: `${FOG_HEIGHT_SHARE * 100}%`,
          opacity: FOG_OPACITY,
        },
        slide,
      ]}
    >
      {tiles.map((i) => (
        <Image key={i} source={FOG} resizeMode="stretch" style={[styles.tile, { left: i * FOG_TILE, width: FOG_TILE }]} />
      ))}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  fog: { position: 'absolute', overflow: 'hidden' },
  // background-position 0 100%, background-size 900px 100%
  tile: { position: 'absolute', top: 0, bottom: 0 },
});
