/**
 * `PaperBackground`: the `.phone` background behind every screen (19.1, 8.5).
 *
 * `.phone { background: var(--paper) var(--tex) }`: the theme's paper colour under the `--tex` tile,
 * repeated at its CSS size of 420 × 420 pt (the 1x PNG on every device, 8.5). `.phone.dark` is the
 * theme's `coal` with no texture. The Reader_Screen passes the paper of its reading aids (37.1).
 * In the Spooky_Theme `.spooky .phone` adds the vignette `inset 0 0 120px 34px rgba(0,0,0,.66)`,
 * an inset shadow, so it paints over the background and under the content. The layer is fixed:
 * it does not scroll with the content, as `.phone` holds the background and `.screen` scrolls.
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';

/** `--tex`, baked at 420 × 420 px (1x) by the Texture_Baker. */
const TEX = require('../../../assets/textures/tex.png');

export interface PaperBackgroundProps {
  /** The background colour (`paper`, `coal`, or the Reader_Screen's reading-aid paper). */
  readonly colour: string;
  /** Whether the `--tex` tile is drawn over the colour. */
  readonly texture: boolean;
}

export const PaperBackground = memo(function PaperBackground({ colour, texture }: PaperBackgroundProps) {
  const tokens = useTokens();
  const vignette = tokens.shadow.phone;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="frame-paper"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colour }]}
    >
      {texture ? (
        <Image testID="frame-tex" source={TEX} resizeMode="repeat" style={StyleSheet.absoluteFill} />
      ) : null}
      {vignette.length > 0 ? (
        <View testID="frame-vignette" style={[StyleSheet.absoluteFill, { boxShadow: vignette }]} />
      ) : null}
    </View>
  );
});
