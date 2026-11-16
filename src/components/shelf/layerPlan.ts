/**
 * What `CssLayerSvg` draws for each linear background layer of a token: a solid fill, a linear
 * gradient on its gradient line, or a repeating gradient as a rotated SVG pattern of bands. Pure: no
 * React or React Native import.
 *
 * A repeating gradient's bands start where CSS starts them: at the gradient line's start point plus the
 * first stop, measured along the line (CSS Images 3, 3.6). Every repeating gradient the shelf objects
 * draw (`--sp-weave`, `--sp-lat`, the Faceout's page block) has hard stops only, so a period is drawn
 * as bands of one colour each; a smooth repeating segment is drawn in the colour of its start.
 */
import type { BackgroundLayer, LinearLayer } from '@/theme/types';

import {
  gradientLine,
  parseColour,
  placeLayer,
  premultipliedStops,
  resolveStops,
  type LayerRect,
  type SvgStop,
} from './cssLayers';

/** Colours a component swaps into a token as `tint()` and the cascade do (`#d9b46a` to `--acc`, ...). */
export type Recolour = Readonly<Record<string, string>>;

export interface Band {
  readonly from: number;
  readonly to: number;
  readonly colour: string;
  readonly opacity: number;
}

export type LayerPaint =
  | { readonly kind: 'fill'; readonly rect: LayerRect; readonly colour: string; readonly opacity: number }
  | {
      readonly kind: 'gradient';
      readonly rect: LayerRect;
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly stops: readonly SvgStop[];
    }
  | {
      readonly kind: 'pattern';
      readonly rect: LayerRect;
      /** SVG rotation of the pattern's x axis onto the gradient line (CSS angle − 90°). */
      readonly rotate: number;
      /** Pattern start along the rotated x axis, in user space. */
      readonly x: number;
      readonly period: number;
      readonly bands: readonly Band[];
    };

const swap = (colour: string, recolour: Recolour | undefined): string => recolour?.[colour] ?? colour;

function paintLinear(layer: LinearLayer, boxW: number, boxH: number, recolour: Recolour | undefined): LayerPaint | null {
  const rect = placeLayer(layer, boxW, boxH);
  if (rect.w <= 0 || rect.h <= 0) return null;
  const stops = layer.stops.map((s) => ({ ...s, colour: swap(s.colour, recolour) }));
  const line = gradientLine(layer.angle, rect.w, rect.h);
  const resolved = resolveStops(stops, line.length);
  if (resolved.length === 0) return null;
  if (resolved.every((s) => s.colour === resolved[0].colour)) {
    const [r, g, b, a] = parseColour(resolved[0].colour);
    return { kind: 'fill', rect, colour: `rgb(${r},${g},${b})`, opacity: a };
  }
  if (!layer.repeating) {
    return {
      kind: 'gradient',
      rect,
      x1: rect.x + line.x1,
      y1: rect.y + line.y1,
      x2: rect.x + line.x2,
      y2: rect.y + line.y2,
      stops: premultipliedStops(resolved, line.length),
    };
  }
  const first = resolved[0].at;
  const period = resolved[resolved.length - 1].at - first;
  if (period <= 0) return null;
  const bands: Band[] = [];
  for (let i = 0; i + 1 < resolved.length; i++) {
    const from = resolved[i].at - first;
    const to = resolved[i + 1].at - first;
    if (to <= from) continue;
    const [r, g, b, a] = parseColour(resolved[i].colour);
    if (a > 0) bands.push({ from, to, colour: `rgb(${r},${g},${b})`, opacity: a });
  }
  // Start of the gradient line projected on its own direction, in user space.
  const start = (rect.x + line.x1) * line.dx + (rect.y + line.y1) * line.dy;
  return { kind: 'pattern', rect, rotate: layer.angle - 90, x: start + first, period, bands };
}

/** The layers to draw, bottom first (a token lists them top first, as CSS does). Non-linear layers are left out. */
export function planLayers(
  layers: readonly BackgroundLayer[],
  boxW: number,
  boxH: number,
  recolour?: Recolour,
): LayerPaint[] {
  const out: LayerPaint[] = [];
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (layer.kind !== 'linear') continue;
    const paint = paintLinear(layer, boxW, boxH, recolour);
    if (paint !== null) out.push(paint);
  }
  return out;
}
