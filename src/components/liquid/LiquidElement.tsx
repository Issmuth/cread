/**
 * `LiquidElement`: a blood button, a blood bar or groove, or a melting candle (Requirement 70).
 *
 * It draws, bottom to top:
 * 1. `plain`: the element's plain Spooky_Theme paint (the CSS gradient face, the bar's fill, the wax
 *    background), shown while no canvas is mounted or its first picture is not drawn yet, and on
 *    the web or after a shader failure (70.11, 70.15). It fills the element.
 * 2. The Liquid_Element's canvas, positioned round the element with the Prototype's padding.
 * 3. `children`: what stays in front (a button's label, a tube's glass, a candle's flame).
 *
 * A touch on a blood button hurries its drips (69.8) without taking the touch.
 * Hosts that need finer control use `useLiquidElement` with `LiquidCanvas` directly.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { LiquidCanvas } from './LiquidCanvas';
import { useLiquidElement, type LiquidElementOptions } from './useLiquidElement';

export interface LiquidElementProps extends LiquidElementOptions {
  readonly plain?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children?: ReactNode;
}

export const LiquidElement = memo(function LiquidElement({ plain, style, testID, children, ...options }: LiquidElementProps) {
  const liquid = useLiquidElement(options);
  const plainStyle = useAnimatedStyle(() => ({ opacity: 1 - liquid.live.get() }));
  const pressable = options.kind === 'button' || options.kind === 'small';

  return (
    <Animated.View
      ref={liquid.ref}
      testID={testID}
      collapsable={false}
      onLayout={liquid.onLayout}
      onTouchStart={pressable ? liquid.hurry : undefined}
      style={style}
    >
      {plain !== undefined ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, plainStyle]}>
          {plain}
        </Animated.View>
      ) : null}
      <LiquidCanvas handle={liquid} />
      {children}
    </Animated.View>
  );
});
