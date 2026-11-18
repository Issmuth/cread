/**
 * `CutFrame`: a box clipped to the `.plate` or `.dialog` polygon (app.css:230-233), drawn as two SVG
 * polygons behind the content: the frame colour over the whole box, and the face, `clip-path:
 * inherit` on the box `inset` pt inside it (the 2 pt `padding`). The face is a colour or a top-to-
 * bottom gradient token (`.dialog p`'s `linear-gradient(#f5dbb3, #ecc998)`).
 */
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type FilterFunction, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { cutPoints, insetBox, type CutShape } from '@/engines/cutShapes';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey, GradientKey } from '@/theme/tokens';
import type { GradientToken } from '@/theme/types';

export type CutFace = { readonly colour: ColourKey } | { readonly gradient: GradientKey };

export interface CutFrameProps {
  readonly shape: CutShape;
  readonly frame: ColourKey;
  readonly face: CutFace;
  /** The `padding` between the frame's edge and the face. */
  readonly inset: number;
  /** A CSS `filter` drawn over the whole frame (`.spooky .dialog`). */
  readonly filter?: readonly FilterFunction[];
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
  readonly testID?: string;
}

/** The colours of a top-to-bottom gradient, spaced evenly as CSS spaces stops without positions. */
export function faceStops(token: GradientToken): { offset: number; colour: string }[] {
  const layer = token.find((l) => l.kind === 'linear');
  if (layer === undefined || layer.kind !== 'linear') return [];
  const n = layer.stops.length;
  return layer.stops.map((s, i) => ({ offset: n === 1 ? 0 : i / (n - 1), colour: s.colour }));
}

export const CutFrame = memo(function CutFrame({ shape, frame, face, inset, filter, style, children, testID }: CutFrameProps) {
  const tokens = useTokens();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b.w === width && b.h === height ? b : { w: width, h: height }));
  };
  const outer = { x: 0, y: 0, w: box.w, h: box.h };
  const inner = insetBox(outer, inset);
  const gradientId = `cut-${shape}-face`;
  const stops = 'gradient' in face ? faceStops(tokens.gradient[face.gradient]) : [];
  const faceFill = 'gradient' in face ? `url(#${gradientId})` : tokens.colour[face.colour];
  return (
    <View
      testID={testID}
      onLayout={onLayout}
      style={[styles.box, { padding: inset }, filter === undefined ? null : { filter: [...filter] }, style]}
    >
      {box.w > 0 && box.h > 0 ? (
        <Svg {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={StyleSheet.absoluteFill} width={box.w} height={box.h}>
          {stops.length > 0 ? (
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                {stops.map((s) => (
                  <Stop key={s.offset} offset={s.offset} stopColor={s.colour} />
                ))}
              </LinearGradient>
            </Defs>
          ) : null}
          <Polygon points={cutPoints(shape, outer)} fill={tokens.colour[frame]} />
          <Polygon points={cutPoints(shape, inner)} fill={faceFill} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'relative' },
});
