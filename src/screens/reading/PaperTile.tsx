/** The `--tex` paper tile over a colour, for paper boxes inside a screen (`.mini`, `.aids-wrap`). */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

/** `--tex`, baked at 420 × 420 px by the Texture_Baker (the tile `PaperBackground` draws). */
const TEX = require('../../../assets/textures/tex.png');

export const PaperTile = memo(function PaperTile({ colour, texture }: { readonly colour: string; readonly texture: boolean }) {
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colour }]}>
      {texture ? <Image source={TEX} resizeMode="repeat" style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
});
