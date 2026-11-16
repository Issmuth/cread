/**
 * The dust in the light (`.dust`, design/spooky.css), drawn with Skia under one fixed mask (66.11):
 * the beam and four fields of motes at 0.6 opacity under
 * `mask-image: linear-gradient(118deg, transparent 14%, #000 32%, #000 50%, transparent 68%)`.
 *
 *   .spooky .live .dust{animation:dust 80s steps(640) infinite}
 *
 * Each field shares one radial gradient, centred on every mote by the mote's own translation. While
 * `live` the fields drift as transforms in 640 steps over 80 s, eight a second (66.5): the canvas
 * redraws only when the step changes, and the mask never moves. Still, the motes rest at their
 * first positions.
 */
import { Canvas, Circle, Group, LinearGradient, Mask, Paint, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { DUST_MS, DUST_OPACITY, dustShift, dustStep } from '@/engines/spookyMotion';
import { useTokens } from '@/theme/ThemeProvider';

import { dustPlan, linearPaint, type MoteLayer } from './dustGeometry';

/** `SkGradientShader::kInterpolateColorsInPremul_Flag`: CSS blends gradient colours premultiplied. */
const PREMUL = 1;

export interface DustBeamProps {
  readonly width: number;
  readonly height: number;
  readonly live: boolean;
}

const Motes = memo(function Motes({ layer, step }: { layer: MoteLayer; step: SharedValue<number> }) {
  const [dx, dy] = layer.drift;
  const transform = useDerivedValue(() => [{ translateX: dustShift(0, dx, step.value) }, { translateY: dustShift(0, dy, step.value) }]);
  return (
    <Group transform={transform}>
      <RadialGradient c={vec(0, 0)} r={layer.radius} colors={[...layer.colours]} positions={[...layer.positions]} flags={PREMUL} />
      {layer.centres.map(([x, y]) => (
        <Group key={`${x},${y}`} transform={[{ translateX: x }, { translateY: y }]}>
          <Circle cx={0} cy={0} r={layer.radius} />
        </Group>
      ))}
    </Group>
  );
});

export const DustBeam = memo(function DustBeam({ width, height, live }: DustBeamProps) {
  const { gradient } = useTokens();
  const phase = useSharedValue(0);

  useEffect(() => {
    phase.value = 0;
    if (!live) {
      cancelAnimation(phase);
      return;
    }
    phase.value = withRepeat(withTiming(1, { duration: DUST_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [live, phase]);

  // Stepped, so the canvas sees a new value only eight times a second.
  const step = useDerivedValue(() => (live ? dustStep(phase.value) : 0));

  const plan = useMemo(() => dustPlan(gradient.dust, width, height), [gradient.dust, width, height]);
  const mask = useMemo(() => {
    const layer = gradient.dustMask[0];
    return layer !== undefined && layer.kind === 'linear' ? linearPaint(layer, width, height) : null;
  }, [gradient.dustMask, width, height]);

  if (mask === null || width <= 0 || height <= 0) return null;

  // CSS lists the top layer first: the motes are drawn from the last layer up, then the beam over them.
  const motes = plan.motes.map((m, i) => <Motes key={`motes${i}`} layer={m} step={step} />).reverse();
  const beams = plan.beams
    .map((b, i) => (
      <Rect key={`beam${i}`} x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(b.start.x, b.start.y)} end={vec(b.end.x, b.end.y)} colors={[...b.colours]} positions={[...b.positions]} flags={PREMUL} />
      </Rect>
    ))
    .reverse();

  return (
    <View testID="spooky-dust" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group layer={<Paint opacity={DUST_OPACITY} />}>
          <Mask
            mode="alpha"
            mask={
              <Rect x={0} y={0} width={width} height={height}>
                <LinearGradient
                  start={vec(mask.start.x, mask.start.y)}
                  end={vec(mask.end.x, mask.end.y)}
                  colors={[...mask.colours]}
                  positions={[...mask.positions]}
                />
              </Rect>
            }
          >
            {motes}
            {beams}
          </Mask>
        </Group>
      </Canvas>
    </View>
  );
});
