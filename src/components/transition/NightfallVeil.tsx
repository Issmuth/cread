/**
 * The nightfall and dawn veil (4.4, 4.5): `.nightfall` and `.nightfall.dawn` in `design/spooky.css`.
 *
 *   .nightfall{position:fixed;inset:0;z-index:100;pointer-events:none;
 *     background:radial-gradient(circle at 50% 40%,rgba(8,4,4,.94),#000);opacity:0;transition:opacity .55s ease-in}
 *   .nightfall.dawn{background:radial-gradient(circle at 50% 40%,#f3e2c4,#d8c8b2);transition-duration:.3s}
 *   .nightfall.on{opacity:1}
 *
 * Opacity runs on the UI thread: to 1 while the phase is `in`, back to 0 once it is `out`, ease-in
 * both ways. The gradient is painted once the veil knows its size; it is transparent until then.
 * It is painted a point wider and taller than the veil: drawn at the veil's fractional size, the SVG
 * came up a pixel short and left a line of the old theme along the right edge.
 */
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { RadialPaint } from '@/components/cards/RadialPaint';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { EASE_IN, VEIL_FADE_MS, type ThemeTransitionKind } from '@/engines/nightfall';
import { useTokens } from '@/theme/ThemeProvider';

const EASE_IN_CURVE = Easing.bezier(...EASE_IN);

export interface NightfallVeilProps {
  readonly kind: ThemeTransitionKind;
  readonly phase: 'in' | 'out';
  readonly testID?: string;
}

export const NightfallVeil = memo(function NightfallVeil({ kind, phase, testID }: NightfallVeilProps) {
  const { gradient, size } = useTokens();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(phase === 'in' ? 1 : 0, { duration: VEIL_FADE_MS[kind], easing: EASE_IN_CURVE });
  }, [phase, kind, opacity]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((old) => (old?.width === width && old.height === height ? old : { width, height }));
  };
  const paint = box === null ? null : { width: Math.ceil(box.width) + 1, height: Math.ceil(box.height) + 1 };
  const inset = {
    top: size.nightfallTop,
    right: size.nightfallRight,
    bottom: size.nightfallBottom,
    left: size.nightfallLeft,
  };

  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      pointerEvents="none"
      onLayout={onLayout}
      style={[styles.veil, inset, fade]}
    >
      {paint !== null ? (
        <View style={StyleSheet.absoluteFill}>
          <RadialPaint
            width={paint.width}
            height={paint.height}
            d={`M0 0H${paint.width}V${paint.height}H0Z`}
            layers={gradient[kind === 'nightfall' ? 'nightfall' : 'nightfallDawn']}
          />
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // z-index:100 under the bats' 101: the overlay draws veils before bats.
  veil: { position: 'absolute', zIndex: 100 },
});
