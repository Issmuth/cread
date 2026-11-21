/**
 * One nightfall bat (4.10): `.fbat` with the `BAT` drawing of `design/spooky.js`.
 *
 *   .fbat{position:fixed;left:0;top:0;z-index:101;pointer-events:none;animation:batfly var(--d) linear var(--dl) both}
 *   @keyframes batfly{from{transform:translate(var(--x0),var(--y0)) scale(var(--s))}to{transform:translate(var(--x1),var(--y1)) scale(var(--s))}}
 *   .fbat svg{display:block;overflow:visible;animation:batbob .46s ease-in-out infinite alternate}
 *   .fbat .wing{transform-box:fill-box;animation:flap .12s ease-in-out infinite alternate}
 *
 * The outer view is the 80 × 40 `.fbat` box, translated then scaled about its centre (React Native's
 * default origin, as CSS's). Before its delay it holds the `from` frame (`both`). The inner view bobs
 * in the bat's own space, so the bob scales with it. The wings' paths are rebuilt from the flock's
 * flap value in a worklet; the bob and flap values are shared by the flock (see `BatFlock`).
 * `filter: blur()` becomes an SVG Gaussian blur over the whole bat, in the same unscaled space.
 * `.fbat path` gives the bat its near-black fill and the moonlit edge that shows it against the veil.
 */
import { memo, useEffect, useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, FeGaussianBlur, Filter, G, Path } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { ART } from '@/components/vector/generated/art';
import {
  BAT_BOB_Y,
  BAT_HEIGHT,
  BAT_WIDTH,
  flapWingPath,
  parseWing,
  type BatFlight,
  type WingShape,
} from '@/engines/nightfall';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function batPath(className: string | undefined): string {
  const node = ART.bat.children.find((c) => c.className === className);
  if (node?.props.d === undefined) throw new Error(`bat art: no path with class ${String(className)}`);
  return node.props.d;
}

const LEFT_D = batPath('wing l');
const RIGHT_D = batPath('wing r');
const BODY_D = batPath(undefined);
const LEFT_WING: WingShape = parseWing(LEFT_D, 'left');
const RIGHT_WING: WingShape = parseWing(RIGHT_D, 'right');

export interface FlyingBatProps {
  readonly flight: BatFlight;
  /** The flock's eased `flap` progress, 0 to 1 and back. */
  readonly flap: SharedValue<number>;
  /** The flock's eased `batbob` progress, 0 to 1 and back. */
  readonly bob: SharedValue<number>;
  readonly testID?: string;
}

export const FlyingBat = memo(function FlyingBat({ flight, flap, bob, testID }: FlyingBatProps) {
  const filterId = `fbat${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const tokens = useTokens();
  const t = useSharedValue(0);
  const { x0, y0, x1, y1, scale, durationMs, delayMs } = flight;

  useEffect(() => {
    t.value = withDelay(delayMs, withTiming(1, { duration: durationMs, easing: Easing.linear }));
    return () => cancelAnimation(t);
  }, [t, delayMs, durationMs]);

  const fly = useAnimatedStyle(() => ({
    transform: [{ translateX: x0 + (x1 - x0) * t.value }, { translateY: y0 + (y1 - y0) * t.value }, { scale }],
  }));
  const bobbing = useAnimatedStyle(() => ({ transform: [{ translateY: BAT_BOB_Y * bob.value }] }));
  const leftWing = useAnimatedProps(() => ({ d: flapWingPath(LEFT_WING, flap.value) }));
  const rightWing = useAnimatedProps(() => ({ d: flapWingPath(RIGHT_WING, flap.value) }));

  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      pointerEvents="none"
      style={[styles.box, { opacity: flight.opacity }, fly]}
    >
      <Animated.View style={bobbing}>
        <Svg width={BAT_WIDTH} height={BAT_HEIGHT} viewBox={ART.bat.viewBox} style={styles.visible}>
          {flight.blur > 0 ? (
            <Defs>
              {/* A wide region, since CSS `filter: blur()` is not clipped to the bat's box. */}
              <Filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
                <FeGaussianBlur stdDeviation={flight.blur} />
              </Filter>
            </Defs>
          ) : null}
          <G
            filter={flight.blur > 0 ? `url(#${filterId})` : undefined}
            fill={tokens.colour.fbatPathFill}
            stroke={tokens.colour.fbatPathStroke}
            strokeWidth={tokens.size.fbatPathStrokeWidth}
          >
            <AnimatedPath d={LEFT_D} animatedProps={leftWing} />
            <AnimatedPath d={RIGHT_D} animatedProps={rightWing} />
            <Path d={BODY_D} />
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // .fbat{position:fixed;left:0;top:0;z-index:101}, sized by its 80 × 40 svg
  box: { position: 'absolute', left: 0, top: 0, width: BAT_WIDTH, height: BAT_HEIGHT, zIndex: 101 },
  visible: { overflow: 'visible' },
});
