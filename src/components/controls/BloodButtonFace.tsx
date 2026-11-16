/**
 * `BloodButtonFace`: a coal button's face under the Spooky_Theme, a Liquid_Element (68.3, 70.2):
 *
 *   .spooky .btn-coal, .spooky .btn-sm.coal { background: linear-gradient(#8f2018, #57110c); color: #f5e8d5 }
 *   .liquid .btn-coal.liq, .liquid .btn-sm.coal.liq { background: none !important; box-shadow: none !important }
 *
 * `plain` is the button's token look (its shadows and the blood gradient face), shown until the
 * Liquid_Renderer's first picture and wherever it does not draw (70.11); the canvas then draws the
 * face in `#9a2419` to `#59110c` with its runs, under the label (`.liq-cv.under`). The face moves with
 * the button's press. `hurryRef` receives the press handler that sets every run off (69.8).
 */
import { memo, useEffect, type ReactNode, type RefObject } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { LiquidCanvas } from '@/components/liquid/LiquidCanvas';
import { useLiquidElement } from '@/components/liquid/useLiquidElement';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

export interface BloodButtonFaceProps {
  readonly kind: 'button' | 'small';
  /** From `useLiquidIndex`. */
  readonly index: number;
  readonly radius: number;
  readonly plain: ReactNode;
  readonly hurryRef: RefObject<(() => void) | null>;
}

export const BloodButtonFace = memo(function BloodButtonFace({ kind, index, radius, plain, hurryRef }: BloodButtonFaceProps) {
  const liquid = useLiquidElement({ kind, index, radius });
  const { hurry } = liquid;
  useEffect(() => {
    hurryRef.current = hurry;
    return () => {
      hurryRef.current = null;
    };
  }, [hurryRef, hurry]);
  const fade = useAnimatedStyle(() => ({ opacity: 1 - liquid.live.get() }));

  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      ref={liquid.ref}
      collapsable={false}
      onLayout={liquid.onLayout}
      pointerEvents="none"
      testID="blood-face"
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>{plain}</Animated.View>
      <LiquidCanvas handle={liquid} />
    </Animated.View>
  );
});
