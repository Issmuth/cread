/**
 * `Surface`: one Prototype box with its CSS painting order, shared by the Niche, Ledge, alcove,
 * cabinet and drawers.
 *
 * CSS paints a box's outer shadows, then its border and backgrounds (the gradient token's colour and
 * gradients, a texture tile on top where the token has one), then its inset shadows, then its content.
 * React Native draws a view's inset shadow under its own children, so the layers are views of their
 * own: the outer view carries the border and outer shadows; an inner view, clipped to the inner
 * radii (outer radius minus the adjacent border), carries the backgrounds, then `under` (extra
 * background layers such as the Niche's floor shade), then the inset shadows, then the content.
 */
import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { backgroundStyle, splitShadow } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { BoxShadowLayer, GradientToken } from '@/theme/types';

import { TextureFill, type TileName } from './TextureFill';

export interface Corners {
  readonly tl: number;
  readonly tr: number;
  readonly br: number;
  readonly bl: number;
}

export interface Sides {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

const NO_BORDER: Sides = { top: 0, right: 0, bottom: 0, left: 0 };

export interface SurfaceProps {
  readonly radii: Corners;
  readonly background: GradientToken;
  readonly shadow: readonly BoxShadowLayer[];
  readonly border?: Sides;
  readonly borderColour?: string;
  readonly texture?: TileName;
  readonly under?: ReactNode;
  /** Size, margins and transforms of the box. */
  readonly style?: StyleProp<ViewStyle>;
  /** Layout of the content inside the border (direction, padding, alignment). */
  readonly contentStyle?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
  readonly testID?: string;
  /** Layout and accessibility props of the outer view. */
  readonly viewProps?: Omit<ViewProps, 'style' | 'children' | 'testID'>;
}

const radiusStyle = (c: Corners): ViewStyle => ({
  borderTopLeftRadius: c.tl,
  borderTopRightRadius: c.tr,
  borderBottomRightRadius: c.br,
  borderBottomLeftRadius: c.bl,
});

/** CSS inner radius: the outer radius less the wider of the two borders meeting at the corner. */
export function innerCorners(c: Corners, b: Sides): Corners {
  return {
    tl: Math.max(0, c.tl - Math.max(b.top, b.left)),
    tr: Math.max(0, c.tr - Math.max(b.top, b.right)),
    br: Math.max(0, c.br - Math.max(b.bottom, b.right)),
    bl: Math.max(0, c.bl - Math.max(b.bottom, b.left)),
  };
}

export const Surface = memo(function Surface({
  radii,
  background,
  shadow,
  border = NO_BORDER,
  borderColour,
  texture,
  under,
  style,
  contentStyle,
  children,
  testID,
  viewProps,
}: SurfaceProps) {
  const { inner, outer } = splitShadow(shadow);
  const layout = useMemo(() => {
    const innerRadii = radiusStyle(innerCorners(radii, border));
    return {
      outer: {
        ...radiusStyle(radii),
        borderTopWidth: border.top,
        borderRightWidth: border.right,
        borderBottomWidth: border.bottom,
        borderLeftWidth: border.left,
        borderColor: borderColour,
        boxShadow: [...outer],
      } satisfies ViewStyle,
      inner: { ...innerRadii, ...backgroundStyle(background) } satisfies ViewStyle,
      inset: { ...innerRadii, boxShadow: [...inner] } satisfies ViewStyle,
    };
  }, [radii, border, borderColour, outer, inner, background]);
  return (
    <View {...viewProps} testID={testID} style={[layout.outer, style]}>
      <View style={[styles.inner, layout.inner, contentStyle]}>
        {texture === undefined ? null : <TextureFill name={texture} />}
        {under}
        {inner.length > 0 ? (
          <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, layout.inset]} />
        ) : null}
        {children}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  inner: { flexGrow: 1, overflow: 'hidden' },
});
