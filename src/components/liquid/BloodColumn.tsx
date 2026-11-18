/**
 * `BloodColumn`: the plain Spooky_Theme look of a progress bar's fill or a race groove's fill
 * (spooky.css, "blood: every progress bar is a glass tube that fills"), shown where the
 * Liquid_Renderer is not drawing (70.11):
 *
 *   .spooky .bar i, .spooky .groove .fill { border-radius: 6px; background: var(--flow) ..., linear-gradient(...);
 *     box-shadow: inset 0 1px 0 ..., inset 0 -1px 1px ..., 0 0 9px ...; transition: width 2.6s cubic-bezier(.3,.5,.2,1) }
 *   .spooky .bar i::after, .spooky .groove .fill::after { right: 1px; top: 16%; width: 4px; height: 42%; border-radius: 50% }
 *   .spooky .bar i.empty::after { display: none }
 *
 * The blood runs in: when the column first shows (68.8) and when it grows, it runs from its old
 * length to the new one over 2.6 s. The run is a translation of the column inside a clip of its
 * final length (71.6); under the Motion_Policy the column stands at its length at once (71.4).
 */
import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { backgroundStyle, splitShadow } from '@/components/controls/background';
import { ShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { BoxShadowLayer, GradientToken } from '@/theme/types';

import { FlowTexture } from './FlowTexture';

/** `transition: width 2.6s cubic-bezier(.3,.5,.2,1)`. */
export const RUN_IN_MS = 2600;
const RUN_IN_EASE = Easing.bezier(0.3, 0.5, 0.2, 1);
/** Hides the column until its length is measured. */
const UNMEASURED = 1e4;

export interface BloodGlint {
  readonly token: GradientToken;
  readonly right: number;
  readonly width: number;
}

export interface BloodColumnProps {
  /** The column's length as a share of the box it stands in, 0 to 100. */
  readonly pct: number;
  /** The column's height in pt. */
  readonly height: number;
  readonly radius: number;
  readonly fill: GradientToken;
  readonly shadow: readonly BoxShadowLayer[];
  readonly glint: BloodGlint;
  /** The Motion_Policy is off: the column runs in and grows, and its streaks flow while `flowing`. */
  readonly animate: boolean;
  /** The screen is in focus and the column is on show. */
  readonly flowing: boolean;
  /** Where the column sits (`position`, `left`, `top`); its width is `pct`. */
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** The column's visible share of its final length when it runs from `from` % to `to` %. */
export function runFrom(from: number, to: number): number {
  if (to <= 0 || from >= to) return 1;
  return from <= 0 ? 0 : from / to;
}

export const BloodColumn = memo(function BloodColumn({
  pct,
  height,
  radius,
  fill,
  shadow,
  glint,
  animate,
  flowing,
  style,
  testID,
}: BloodColumnProps) {
  const reveal = useSharedValue(animate ? 0 : 1);
  const length = useSharedValue(UNMEASURED);
  const [width, setWidth] = useState(0);
  const shown = useRef(false);
  const last = useRef(0);

  useEffect(() => {
    const from = shown.current ? last.current : 0;
    shown.current = true;
    last.current = pct;
    cancelAnimation(reveal);
    const start = runFrom(from, pct);
    if (!animate || start >= 1) {
      reveal.set(1);
      return;
    }
    reveal.set(start);
    reveal.set(withTiming(1, { duration: RUN_IN_MS, easing: RUN_IN_EASE }));
  }, [pct, animate, reveal]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (reveal.get() - 1) * length.get() }] }));
  const glow = useAnimatedStyle(() => ({ opacity: reveal.get() }));

  if (pct <= 0) return null;
  const { inner, outer } = splitShadow(shadow);
  const round = { borderRadius: radius };
  const flow = fill.some((layer) => layer.kind === 'texture' && layer.name === 'flow');
  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    length.set(w);
    setWidth(w);
  };

  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      pointerEvents="none"
      testID={testID}
      onLayout={onLayout}
      style={[style, { width: `${Math.min(100, pct)}%`, height }]}
    >
      {outer.length > 0 ? <Animated.View style={[StyleSheet.absoluteFill, round, { boxShadow: [...outer] }, glow]} /> : null}
      <View style={[StyleSheet.absoluteFill, round, styles.clip]}>
        <Animated.View style={[StyleSheet.absoluteFill, round, styles.clip, backgroundStyle(fill), slide]}>
          {flow ? <FlowTexture width={width} moving={animate && flowing} /> : null}
          {inner.length > 0 ? <ShadowView style={[StyleSheet.absoluteFill, round, { boxShadow: [...inner] }]} /> : null}
          <View
            testID="blood-glint"
            style={[
              styles.glint,
              { right: glint.right, width: glint.width, top: height * 0.16, height: height * 0.42 },
              backgroundStyle(glint.token),
            ]}
          />
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  // ::after { position: absolute; border-radius: 50% }
  glint: { position: 'absolute', borderRadius: '50%' },
});
