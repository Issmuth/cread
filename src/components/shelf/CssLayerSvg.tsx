/**
 * `CssLayerSvg`: the linear background layers of a gradient token drawn in SVG at their CSS positions
 * and sizes (see layerPlan.ts). The shelf objects use it where React Native's `backgroundImage` cannot
 * place a layer: sized and positioned layers, repeating gradients and stops at `calc()` positions.
 * Absolutely fills its parent, hidden from screen readers and touches.
 */
import { memo, useId, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Pattern, Rect, Stop } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { BackgroundLayer } from '@/theme/types';

import { planLayers, type LayerPaint, type Recolour } from './layerPlan';

export interface CssLayerSvgProps {
  /** Top layer first, as in the token. */
  readonly layers: readonly BackgroundLayer[];
  readonly width: number;
  readonly height: number;
  readonly recolour?: Recolour;
  readonly testID?: string;
}

function Paint({ paint, id }: { paint: LayerPaint; id: string }) {
  const { rect } = paint;
  if (paint.kind === 'fill') {
    return <Rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={paint.colour} fillOpacity={paint.opacity} />;
  }
  if (paint.kind === 'gradient') {
    return (
      <>
        <Defs>
          <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={paint.x1} y1={paint.y1} x2={paint.x2} y2={paint.y2}>
            {paint.stops.map((s, i) => (
              <Stop key={i} offset={s.offset} stopColor={s.colour} stopOpacity={s.opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={`url(#${id})`} />
      </>
    );
  }
  return (
    <>
      <Defs>
        <Pattern
          id={id}
          patternUnits="userSpaceOnUse"
          x={paint.x}
          y={0}
          width={paint.period}
          height={paint.period}
          patternTransform={`rotate(${paint.rotate})`}
        >
          {paint.bands.map((b, i) => (
            <Rect key={i} x={b.from} y={0} width={b.to - b.from} height={paint.period} fill={b.colour} fillOpacity={b.opacity} />
          ))}
        </Pattern>
      </Defs>
      <Rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={`url(#${id})`} />
    </>
  );
}

export const CssLayerSvg = memo(function CssLayerSvg({ layers, width, height, recolour, testID }: CssLayerSvgProps) {
  // SVG ids are document-wide on web: one prefix per drawing, letters and digits only.
  const prefix = `css${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const paints = useMemo(() => planLayers(layers, width, height, recolour), [layers, width, height, recolour]);
  if (width <= 0 || height <= 0) return null;
  return (
    <Svg
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      width={width}
      height={height}
      pointerEvents="none"
      style={styles.fill}
    >
      {paints.map((paint, i) => (
        <Paint key={i} paint={paint} id={`${prefix}l${i}`} />
      ))}
    </Svg>
  );
});

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0 },
});
