/**
 * The Guide's spotlight: the screen dimmed, with a soft-edged hole of light round the target, ringed
 * by day with lamplight and after dark with a cold spectral glow that slowly breathes. The hole glides
 * from target to target on the UI thread (Skia reads the shared values directly); with no target it
 * closes to a point and the whole screen is dimmed.
 */
import { BlurMask, Canvas, Group, Paint, Rect, RoundedRect } from '@shopify/react-native-skia';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

export interface SpotlightHole {
  readonly x: SharedValue<number>;
  readonly y: SharedValue<number>;
  readonly width: SharedValue<number>;
  readonly height: SharedValue<number>;
  readonly radius: SharedValue<number>;
}

export interface SpotlightLook {
  readonly dim: string;
  readonly ring: string;
  /** The ring's glow, in pt. */
  readonly glow: number;
  /** How much the ring breathes (0: steady). */
  readonly breathe: number;
}

export const SPOTLIGHT_LOOK: { readonly day: SpotlightLook; readonly spooky: SpotlightLook } = {
  day: { dim: 'rgba(22,14,8,0.66)', ring: 'rgba(255,214,140,0.95)', glow: 7, breathe: 0.12 },
  spooky: { dim: 'rgba(3,8,11,0.76)', ring: 'rgba(150,240,215,0.95)', glow: 10, breathe: 0.4 },
};

/** The hole's edge is this soft. */
const FEATHER = 5;

export interface SpotlightProps {
  readonly width: number;
  readonly height: number;
  /** The holes; one not in use is closed to a point. */
  readonly holes: readonly SpotlightHole[];
  /** 0 to 1: the dimming and ring fade in and out with it. */
  readonly shown: SharedValue<number>;
  /** 0 to 1: the ring shows only round a target. */
  readonly ringShown: SharedValue<number>;
  readonly look: SpotlightLook;
  readonly clock: SharedValue<number>;
  readonly calm: boolean;
}

export const Spotlight = memo(function Spotlight({ width, height, holes, shown, ringShown, look, clock, calm }: SpotlightProps) {
  const ring = useDerivedValue(() => {
    const breath = calm ? 1 : 1 - look.breathe * (0.5 + 0.5 * Math.sin(clock.value / 700));
    return ringShown.value * breath;
  });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group opacity={shown}>
          <Group layer={<Paint />}>
            <Rect x={0} y={0} width={width} height={height} color={look.dim} />
            {holes.map((hole, i) => (
              <RoundedRect key={i} x={hole.x} y={hole.y} width={hole.width} height={hole.height} r={hole.radius} color="black" blendMode="dstOut">
                <BlurMask blur={FEATHER} style="normal" />
              </RoundedRect>
            ))}
          </Group>
          <Group opacity={ring}>
            {holes.map((hole, i) => (
              <RoundedRect
                key={i}
                x={hole.x}
                y={hole.y}
                width={hole.width}
                height={hole.height}
                r={hole.radius}
                color={look.ring}
                style="stroke"
                strokeWidth={2}
              >
                <BlurMask blur={look.glow} style="solid" />
              </RoundedRect>
            ))}
          </Group>
        </Group>
      </Canvas>
    </View>
  );
});
