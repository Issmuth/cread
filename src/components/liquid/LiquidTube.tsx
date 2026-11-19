/**
 * `LiquidTube`: a progress bar (`.bar`) or a race groove (`.groove`) under the Spooky_Theme, as a
 * Liquid_Element (68.7, 70.2, 70.3):
 *
 *   .liquid .bar.liq i, .liquid .groove.liq .fill { opacity: 0 }
 *   .liquid .bar.liq::after { inset: 1.5px 4px auto 4px; height: 30%; border-radius: 6px;
 *                             background: linear-gradient(rgba(255,255,255,.26), rgba(255,255,255,0)) }
 *
 * The tube (the host's own box, with its background and shadows) holds, bottom to top: the plain
 * blood column (`BloodColumn`), shown until the Liquid_Renderer's first picture and wherever it
 * does not draw (70.11); the Liquid_Renderer's canvas, whose column runs in from empty (68.8) and
 * stands at its length under the Motion_Policy (71.4); a bar's glass, over the drawn blood; then
 * `children` (a groove's Checkpoint markers).
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { memo, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { BloodColumn, type BloodColumnProps } from './BloodColumn';
import { LiquidCanvas } from './LiquidCanvas';
import { useLiquidElement } from './useLiquidElement';

export interface LiquidTubeProps {
  readonly kind: 'bar' | 'groove';
  /** From `useLiquidIndex`. */
  readonly index: number;
  /** The fill, 0 to 100. */
  readonly pct: number;
  /** The tube's size, corners, background and shadows. */
  readonly style: StyleProp<ViewStyle>;
  /** The plain column's look and place in the tube. */
  readonly column: Omit<BloodColumnProps, 'pct' | 'animate' | 'flowing' | 'testID'>;
  readonly children?: ReactNode;
  readonly testID?: string;
}

export const LiquidTube = memo(function LiquidTube({ kind, index, pct, style, column, children, testID }: LiquidTubeProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const calm = useMotionPolicy();
  const focused = useScreenFocused();
  const fill = Math.min(100, Math.max(0, pct));
  const liquid = useLiquidElement({ kind, index, progress: fill / 100 });
  const plain = useAnimatedStyle(() => ({ opacity: 1 - liquid.live.get() }));
  const drawn = useAnimatedStyle(() => ({ opacity: liquid.live.get() }));

  return (
    <AnimatedShadowView ref={liquid.ref} collapsable={false} onLayout={liquid.onLayout} style={style} testID={testID}>
      <Animated.View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, plain]}>
        <BloodColumn {...column} pct={fill} animate={!calm} flowing={focused && liquid.canvas === null} testID={`${kind}-blood`} />
      </Animated.View>
      <LiquidCanvas handle={liquid} />
      {kind === 'bar' ? (
        <Animated.View
          {...HIDDEN_FROM_SCREEN_READERS}
          pointerEvents="none"
          testID="bar-glass"
          style={[
            styles.glass,
            {
              top: s.liquidBarLiqAfterTop,
              left: s.liquidBarLiqAfterLeft,
              right: s.liquidBarLiqAfterRight,
              borderRadius: s.liquidBarLiqAfterBorderRadius,
            },
            backgroundStyle(tokens.gradient.liquidBarLiqAfter),
            drawn,
          ]}
        />
      ) : null}
      {children}
    </AnimatedShadowView>
  );
});

const styles = StyleSheet.create({
  // .liquid .bar.liq::after { position: absolute; height: 30% }
  glass: { position: 'absolute', height: '30%' },
});
