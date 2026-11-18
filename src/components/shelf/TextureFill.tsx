/**
 * `TextureFill`: a baked texture tile (Requirement 8) repeated over its parent at the tile's CSS size.
 *
 * The Texture_Baker writes `--wood` (320 × 160 pt), `--grain` and `--grain-soft` (160 × 160 pt) and
 * `--flow` (140 × 14 pt) at @2x and @3x, and `--plaster` (300 × 300 pt) and `--tex` (420 × 420 pt)
 * at 1x (8.1). Each is required by its base name (`wood.png`): Metro bundles the `@2x` and `@3x`
 * files under it and loads the one matching the screen density.
 *
 * The tiles are laid out as images of the tile's size in pt, from the parent's top-left corner as a
 * CSS background starts, rather than with `resizeMode="repeat"`. On Android that mode tiles at the
 * bitmap's own pixel size, which depends on the density the asset was loaded for, and shrinks the
 * whole tile when it is larger than the view, so a spine's grain came out at the spine's width; it
 * also draws a full-size copy of every textured view, which used hundreds of MB of memory. Every
 * tile shares the one decoded image. Hidden from screen readers and from touches.
 */
import { memo, useState } from 'react';
import { Image, PixelRatio, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

export type TileName = 'wood' | 'grain' | 'grainSoft' | 'flow' | 'plaster' | 'tex';

const TILES: Readonly<Record<TileName, ImageSourcePropType>> = {
  wood: require('../../../assets/textures/wood.png'),
  grain: require('../../../assets/textures/grain.png'),
  grainSoft: require('../../../assets/textures/grain-soft.png'),
  // `--flow`, the blood's streaks (spooky.css)
  flow: require('../../../assets/textures/flow.png'),
  // `--plaster` and `--tex` ship at 1x only: the same file serves every density
  plaster: require('../../../assets/textures/plaster.png'),
  tex: require('../../../assets/textures/tex.png'),
};

/** Each tile's CSS `background-size` in pt. */
export const TILE_SIZES: Readonly<Record<TileName, { readonly width: number; readonly height: number }>> = {
  wood: { width: 320, height: 160 },
  grain: { width: 160, height: 160 },
  grainSoft: { width: 160, height: 160 },
  flow: { width: 140, height: 14 },
  plaster: { width: 300, height: 300 },
  tex: { width: 420, height: 420 },
};

/** The tile's image; Metro picks its @2x or @3x file for the screen. */
export function tileSource(name: TileName): ImageSourcePropType {
  return TILES[name];
}

/** The tiles' places over a box of `width` × `height` pt, whole device pixels apart so no seam shows. */
export function tilePlaces(name: TileName, width: number, height: number, round = PixelRatio.roundToNearestPixel) {
  const w = round(TILE_SIZES[name].width);
  const h = round(TILE_SIZES[name].height);
  const places: { left: number; top: number; width: number; height: number }[] = [];
  for (let top = 0; top < height; top += h) {
    for (let left = 0; left < width; left += w) places.push({ left, top, width: w, height: h });
  }
  return places;
}

export interface TextureFillProps {
  readonly name: TileName;
  readonly testID?: string;
}

export const TextureFill = memo(function TextureFill({ name, testID }: TextureFillProps) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b.width === width && b.height === height ? b : { width, height }));
  };
  const source = TILES[name];
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} testID={testID} pointerEvents="none" onLayout={onLayout} style={styles.fill}>
      {tilePlaces(name, box.width, box.height).map((place) => (
        <Image
          key={`${place.left}|${place.top}`}
          source={source}
          resizeMode="stretch"
          fadeDuration={0}
          style={[styles.tile, place]}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  tile: { position: 'absolute' },
});
