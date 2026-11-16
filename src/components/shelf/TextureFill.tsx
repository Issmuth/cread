/**
 * `TextureFill`: a baked texture tile (Requirement 8) repeated over its parent at the tile's CSS size.
 *
 * The Texture_Baker writes `--wood` (320 × 160 pt), `--grain` and `--grain-soft` (160 × 160 pt) and
 * `--flow` (140 × 14 pt) at @2x and @3x, and `--plaster` (300 × 300 pt) at 1x; the tile matching the
 * screen density is drawn (8.1). Metro reads the scale from the
 * file name, so the tile repeats at its CSS size in pt. Hidden from screen readers and from touches.
 */
import { memo } from 'react';
import { Image, PixelRatio, StyleSheet, type ImageSourcePropType } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

export type TileName = 'wood' | 'grain' | 'grainSoft' | 'flow' | 'plaster';

/** `--plaster` (300 × 300 pt) ships at 1x only (8.1): the same file serves every density. */
const PLASTER: ImageSourcePropType = require('../../../assets/textures/plaster.png');

const TILES: Readonly<Record<TileName, readonly [x2: ImageSourcePropType, x3: ImageSourcePropType]>> = {
  wood: [require('../../../assets/textures/wood@2x.png'), require('../../../assets/textures/wood@3x.png')],
  grain: [require('../../../assets/textures/grain@2x.png'), require('../../../assets/textures/grain@3x.png')],
  grainSoft: [
    require('../../../assets/textures/grain-soft@2x.png'),
    require('../../../assets/textures/grain-soft@3x.png'),
  ],
  // `--flow` (140 × 14 pt), the blood's streaks (spooky.css)
  flow: [require('../../../assets/textures/flow@2x.png'), require('../../../assets/textures/flow@3x.png')],
  plaster: [PLASTER, PLASTER],
};

/** The @3x tile on screens of 2.5 device pixels per pt or more, the @2x tile otherwise. */
export function tileSource(name: TileName, pixelRatio: number = PixelRatio.get()): ImageSourcePropType {
  return TILES[name][pixelRatio >= 2.5 ? 1 : 0];
}

export interface TextureFillProps {
  readonly name: TileName;
  readonly testID?: string;
}

export const TextureFill = memo(function TextureFill({ name, testID }: TextureFillProps) {
  return (
    <Image
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={testID}
      source={tileSource(name)}
      resizeMode="repeat"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    />
  );
});
