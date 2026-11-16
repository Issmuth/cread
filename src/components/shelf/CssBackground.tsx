/**
 * `CssBackground`: every layer of a gradient token drawn in CSS painting order, bottom layer first
 * (a token lists them top first): the colour, linear gradients at their CSS positions
 * (`CssLayerSvg`), radial gradients with their size and centre (`RadialPaint`) and baked texture
 * tiles (`TextureFill`). For boxes whose backgrounds mix a texture between gradients, such as the
 * Spooky_Theme Niche (the oak plank and shade over `--plaster` over the wall, 68.4, 8.9).
 * Absolutely fills its parent, hidden from screen readers and touches.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { RadialPaint } from '@/components/cards/RadialPaint';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { BackgroundLayer, GradientToken } from '@/theme/types';

import { CssLayerSvg } from './CssLayerSvg';
import { TextureFill, type TileName } from './TextureFill';

const TILES: readonly string[] = ['wood', 'grain', 'grainSoft', 'flow', 'plaster'] satisfies readonly TileName[];

function isTile(name: string): name is TileName {
  return TILES.includes(name);
}

export interface CssBackgroundProps {
  readonly layers: GradientToken;
  readonly width: number;
  readonly height: number;
  readonly testID?: string;
}

function layerView(layer: BackgroundLayer, i: number, width: number, height: number): ReactNode {
  if (layer.kind === 'colour') return <View key={i} style={[StyleSheet.absoluteFill, { backgroundColor: layer.colour }]} />;
  if (layer.kind === 'linear') return <CssLayerSvg key={i} layers={[layer]} width={width} height={height} />;
  if (layer.kind === 'radial') {
    if (width <= 0 || height <= 0) return null;
    return <RadialPaint key={i} width={width} height={height} d={`M0 0H${width}V${height}H0Z`} layers={[layer]} />;
  }
  if (layer.kind === 'texture' && isTile(layer.name)) return <TextureFill key={i} name={layer.name} testID={`texture-${layer.name}`} />;
  return null;
}

export const CssBackground = memo(function CssBackground({ layers, width, height, testID }: CssBackgroundProps) {
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" testID={testID} style={StyleSheet.absoluteFill}>
      {layers.map((_, i) => layerView(layers[layers.length - 1 - i], layers.length - 1 - i, width, height))}
    </View>
  );
});
