/**
 * Inset shadows on a layer of their own that the GPU keeps (71.6).
 *
 * Android draws a blurred inset shadow again on every frame the window is drawn: each one is a
 * blurred mask the size of its element, made on the render thread. The debossed panels, wells and
 * grooves of the look put one on nearly every element, and together they took about 9 ms of each
 * frame on the Today_Screen, so scrolling and the Spooky_Theme's effects missed most frames. Here
 * they are drawn once into a texture the GPU reuses until the element changes.
 *
 * - `ShadowView` is a `View` that does this with its own `boxShadow`: the outer layers stay on the
 *   view, and the inset layers, when one of them is blurred, move to a layer laid first among its
 *   children (over its background and under its content, where an inset shadow lies), with the
 *   view's corner radii less its border widths, as the inset shadow follows the border's inner edge.
 *   Without a blurred inset layer it is a plain `View`. The layer's test id is the view's plus `-inset`.
 * - `InsetShadow` is that layer, for an element that draws its own.
 */
import { memo, type ComponentRef, type Ref } from 'react';
import { StyleSheet, View, type BoxShadowValue, type ViewProps, type ViewStyle } from 'react-native';
import { createAnimatedComponent } from 'react-native-reanimated';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

export interface InsetShadowProps {
  /** Every layer of the shadow: only the inset ones are drawn here. */
  readonly layers: readonly BoxShadowValue[];
  /** One radius for every corner, or the corner radii as a style. */
  readonly radius?: number | ViewStyle;
  readonly testID?: string;
}

function isInset(layer: BoxShadowValue): boolean {
  return layer.inset === true;
}

function blurred(layer: BoxShadowValue): boolean {
  return Number(layer.blurRadius ?? 0) > 0;
}

/** A shadow's outer layers. */
export function outerShadow(layers: readonly BoxShadowValue[]): BoxShadowValue[] {
  return layers.filter((layer) => !isInset(layer));
}

export const InsetShadow = memo(function InsetShadow({ layers, radius = 0, testID }: InsetShadowProps) {
  const inner = layers.filter(isInset);
  if (inner.length === 0) return null;
  const corners: ViewStyle = typeof radius === 'number' ? { borderRadius: radius } : radius;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      pointerEvents="none"
      renderToHardwareTextureAndroid
      style={[StyleSheet.absoluteFill, corners, { boxShadow: inner }]}
    />
  );
});

/** A corner radius less the border on its sides; a percentage is kept as it is. */
type Radius = ViewStyle['borderRadius'];

function innerRadius(r: Radius, ...borders: (number | undefined)[]): Radius {
  if (typeof r !== 'number') return r;
  return Math.max(0, r - Math.max(0, ...borders.map((b) => b ?? 0)));
}

/** The padding box's corner radii of a flattened style. */
function innerCorners(f: ViewStyle): ViewStyle {
  const all = f.borderRadius;
  const bw = f.borderWidth;
  const top = f.borderTopWidth ?? bw;
  const right = f.borderRightWidth ?? f.borderEndWidth ?? bw;
  const bottom = f.borderBottomWidth ?? bw;
  const left = f.borderLeftWidth ?? f.borderStartWidth ?? bw;
  return {
    borderTopLeftRadius: innerRadius(f.borderTopLeftRadius ?? f.borderTopStartRadius ?? all, top, left),
    borderTopRightRadius: innerRadius(f.borderTopRightRadius ?? f.borderTopEndRadius ?? all, top, right),
    borderBottomRightRadius: innerRadius(f.borderBottomRightRadius ?? f.borderBottomEndRadius ?? all, bottom, right),
    borderBottomLeftRadius: innerRadius(f.borderBottomLeftRadius ?? f.borderBottomStartRadius ?? all, bottom, left),
  };
}

export type ShadowViewProps = ViewProps & { readonly ref?: Ref<ComponentRef<typeof View>> };

export function ShadowView({ style, children, ref, ...rest }: ShadowViewProps) {
  const flat = StyleSheet.flatten(style) as ViewStyle | undefined;
  const shadow = flat?.boxShadow;
  if (flat === undefined || !Array.isArray(shadow) || !shadow.some((l) => isInset(l) && blurred(l))) {
    return (
      <View ref={ref} style={style} {...rest}>
        {children}
      </View>
    );
  }
  return (
    <View ref={ref} style={[style, { boxShadow: outerShadow(shadow) }]} {...rest}>
      <InsetShadow layers={shadow} radius={innerCorners(flat)} testID={rest.testID === undefined ? undefined : `${rest.testID}-inset`} />
      {children}
    </View>
  );
}

/** `ShadowView` taking Reanimated's animated styles (which must leave `boxShadow` alone). */
export const AnimatedShadowView = createAnimatedComponent(ShadowView);
