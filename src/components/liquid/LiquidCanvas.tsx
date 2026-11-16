/**
 * `LiquidCanvas`: the one Skia canvas of a Liquid_Element (70.15), the `.liq-cv` of `liquid.js`.
 *
 * The picture of a `w` x `h` pt element (with its padding) is drawn at `px` = scale x quality device
 * px per pt (70.8, 70.9): the canvas view is that many device px and a transform scales it back to
 * layout size, so a lower quality shades fewer pixels. Only the rect from the top down to the
 * picture's `rows` is shaded (70.7); while no new picture is written the canvas keeps the last one
 * (70.6). The canvas is decorative: hidden from screen readers and never taking touches (72.4).
 */
import { Canvas, Rect, Shader, type Uniforms } from '@shopify/react-native-skia';
import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { canvasMetrics } from '@/engines/liquidElement';

import type { LiquidCanvasSource, LiquidHandle } from './useLiquidElement';

export const LiquidCanvas = memo(function LiquidCanvas({ handle }: { readonly handle: LiquidHandle }) {
  return handle.canvas === null ? null : <LiquidPictureView source={handle.canvas} />;
});

function LiquidPictureView({ source }: { readonly source: LiquidCanvasSource }) {
  const { effect, picture, layout, quality, pad, scale, pixelRatio } = source;
  const frame = useAnimatedStyle(() => {
    const L = layout.get();
    const m = canvasMetrics(L.width + pad[0] + pad[2], L.height + pad[1] + pad[3], scale, quality.get(), pixelRatio);
    return { width: m.width, height: m.height, transform: [{ scale: 1 / m.unit }] };
  });
  const uniforms = useDerivedValue<Uniforms>(() => picture.get().uniforms);
  const width = useDerivedValue(() => picture.get().width);
  const rows = useDerivedValue(() => picture.get().rows);

  return (
    <Animated.View
      pointerEvents="none"
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="liquid-canvas"
      style={[styles.frame, { left: -pad[0], top: -pad[1] }, frame]}
    >
      <Canvas style={styles.fill} colorSpace="srgb">
        <Rect x={0} y={0} width={width} height={rows}>
          <Shader source={effect} uniforms={uniforms} />
        </Rect>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // .liq-cv { position: absolute; pointer-events: none }, drawn from the element's top left
  frame: { position: 'absolute', transformOrigin: 'left top' },
  fill: { flex: 1 },
});
