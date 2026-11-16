/**
 * Token-to-style helpers shared by the controls. Pure: no React import.
 *
 * - `backgroundStyle` turns a gradient token (3.4) into React Native's `backgroundColor` plus a CSS
 *   `backgroundImage` string (linear and radial layers, top layer first as in CSS). Layers React
 *   Native cannot draw from a string (textures, run-time images, conic, repeating, per-element `$var`
 *   values) are left out; their drawing belongs to the component that owns them.
 * - `splitShadow` separates a `box-shadow` token into its inset and outer layers, so a control can
 *   draw the outer layers on a layer of their own and fade between rest and `:active` shadows by
 *   opacity (71.6) instead of animating the shadow geometry.
 */
import type { BoxShadowValue } from 'react-native';

import type { BackgroundLayer, BoxShadowLayer, GradientStop, GradientToken } from '@/theme/types';

export interface BackgroundStyle {
  backgroundColor?: string;
  backgroundImage?: string;
}

/** `calc(50% + 0px)`: the generator resolved the custom property to zero, so it is the percentage. */
const CALC_PLUS_ZERO = /calc\((-?[\d.]+%) \+ 0px\)/g;

function plainLength(value: string): string | null {
  const v = value.replace(CALC_PLUS_ZERO, '$1');
  if (v.includes('$') || v.includes('calc(')) return null;
  return v === '0' ? '0%' : v;
}

/** `#000 0 16%` is CSS shorthand for two stops of one colour; React Native takes them one by one. */
function stopList(stops: readonly GradientStop[]): string | null {
  const parts: string[] = [];
  for (const stop of stops) {
    if (stop.colour.includes('$')) return null;
    if (stop.positions.length === 0) {
      parts.push(stop.colour);
      continue;
    }
    for (const position of stop.positions) {
      const length = plainLength(position);
      if (length === null) return null;
      parts.push(`${stop.colour} ${length}`);
    }
  }
  return parts.join(', ');
}

function layerImage(layer: BackgroundLayer): string | null {
  if (layer.kind === 'linear') {
    if (layer.repeating || layer.size !== undefined || layer.position !== undefined) return null;
    const stops = stopList(layer.stops);
    return stops === null ? null : `linear-gradient(${layer.angle}deg, ${stops})`;
  }
  if (layer.kind === 'radial') {
    if (layer.repeating || layer.size !== undefined || layer.position !== undefined) return null;
    const at = plainLength(layer.at);
    const stops = stopList(layer.stops);
    if (at === null || stops === null) return null;
    const shape = layer.extent === undefined ? layer.shape : `${layer.shape} ${layer.extent}`;
    return `radial-gradient(${shape} at ${at}, ${stops})`;
  }
  return null;
}

const backgroundCache = new WeakMap<GradientToken, BackgroundStyle>();

export function backgroundStyle(token: GradientToken): BackgroundStyle {
  const cached = backgroundCache.get(token);
  if (cached !== undefined) return cached;
  const out: BackgroundStyle = {};
  const images: string[] = [];
  for (const layer of token) {
    if (layer.kind === 'colour') out.backgroundColor = layer.colour;
    else {
      const image = layerImage(layer);
      if (image !== null) images.push(image);
    }
  }
  if (images.length > 0) out.backgroundImage = images.join(', ');
  backgroundCache.set(token, out);
  return out;
}

export interface SplitShadow {
  readonly inner: readonly BoxShadowValue[];
  readonly outer: readonly BoxShadowValue[];
}

const shadowCache = new WeakMap<readonly BoxShadowLayer[], SplitShadow>();

export function splitShadow(layers: readonly BoxShadowLayer[]): SplitShadow {
  const cached = shadowCache.get(layers);
  if (cached !== undefined) return cached;
  const split: SplitShadow = {
    inner: layers.filter((layer) => layer.inset),
    outer: layers.filter((layer) => !layer.inset),
  };
  shadowCache.set(layers, split);
  return split;
}
