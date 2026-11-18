/**
 * `CssLayerSvg`: the linear background layers of a gradient token drawn at their CSS positions and
 * sizes (see layerPlan.ts). The shelf objects use it where React Native's `backgroundImage` cannot
 * place a layer: sized and positioned layers, repeating gradients and stops at `calc()` positions.
 * Absolutely fills its parent, hidden from screen readers and touches.
 *
 * A solid layer is a view of its colour and a gradient a view whose `backgroundImage` is the gradient
 * on the layer's own box, with the stops the plan resolved along the CSS gradient line. Only a
 * repeating gradient is drawn in SVG, as a rotated pattern. An SVG costs far more to create than a
 * view (each element is a native view of its own and the drawing is made in software), and a shelf
 * of spines made dozens of them, the most of a 0.85 s stall on first opening the Library_Screen.
 */
import { memo, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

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

type PatternPaint = Extract<LayerPaint, { kind: 'pattern' }>;

/** `rgb(r,g,b)` at `opacity` as `rgba(r,g,b,opacity)`. */
function withAlpha(rgb: string, opacity: number): string {
  return `rgba(${rgb.slice(rgb.indexOf('(') + 1, rgb.indexOf(')'))},${opacity})`;
}

/** A plan's gradient as a CSS `linear-gradient()` on the layer's box: its angle and its stops along the line. */
export function gradientImage(paint: Extract<LayerPaint, { kind: 'gradient' }>): string {
  const angle = (Math.atan2(paint.x2 - paint.x1, -(paint.y2 - paint.y1)) * 180) / Math.PI;
  const stops = paint.stops.map((s) => `${withAlpha(s.colour, s.opacity)} ${+(s.offset * 100).toFixed(3)}%`);
  return `linear-gradient(${+angle.toFixed(3)}deg, ${stops.join(', ')})`;
}

function PaintView({ paint }: { paint: Exclude<LayerPaint, PatternPaint> }) {
  const { rect } = paint;
  const box = { left: rect.x, top: rect.y, width: rect.w, height: rect.h };
  if (paint.kind === 'fill') {
    return <View style={[styles.abs, box, { backgroundColor: withAlpha(paint.colour, paint.opacity) }]} />;
  }
  return <View style={[styles.abs, box, { backgroundImage: gradientImage(paint) }]} />;
}

function BandPattern({ paint, id }: { paint: PatternPaint; id: string }) {
  const { rect } = paint;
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

/** The paints in drawing order, with neighbouring patterns gathered into one SVG. */
function runs(paints: readonly LayerPaint[]) {
  const out: ({ kind: 'view'; paint: Exclude<LayerPaint, PatternPaint>; at: number } | { kind: 'svg'; paints: { paint: PatternPaint; at: number }[] })[] = [];
  paints.forEach((paint, at) => {
    if (paint.kind !== 'pattern') {
      out.push({ kind: 'view', paint, at });
      return;
    }
    const last = out[out.length - 1];
    if (last?.kind === 'svg') last.paints.push({ paint, at });
    else out.push({ kind: 'svg', paints: [{ paint, at }] });
  });
  return out;
}

export const CssLayerSvg = memo(function CssLayerSvg({ layers, width, height, recolour, testID }: CssLayerSvgProps) {
  // SVG ids are document-wide on web: one prefix per drawing, letters and digits only.
  const prefix = `css${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const parts = useMemo(() => runs(planLayers(layers, width, height, recolour)), [layers, width, height, recolour]);
  if (width <= 0 || height <= 0) return null;
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} testID={testID} pointerEvents="none" style={[styles.fill, { width, height }]}>
      {parts.map((part, i) =>
        part.kind === 'view' ? (
          <PaintView key={i} paint={part.paint} />
        ) : (
          <Svg key={i} width={width} height={height} style={styles.fill}>
            {part.paints.map(({ paint, at }) => (
              <BandPattern key={at} paint={paint} id={`${prefix}l${at}`} />
            ))}
          </Svg>
        ),
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0 },
  abs: { position: 'absolute' },
});
