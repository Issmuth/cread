/**
 * `NicheEnd`: the end of a finished shelf under the Spooky_Theme (68.5), using the shelf-skull.png
 * image asset which shows a skull resting on books with decorative corners.
 *
 * Replaces the custom SVG-based bookend and skull implementation with a single image asset.
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

const SHELF_SKULL = require('../../../assets/shelf-skull.png');

/** Combined width approximating the original bookend (34px) + gap + skull (92px) ≈ 130px */
const SHELF_SKULL_WIDTH = 100;

export const NicheEnd = memo(function NicheEnd({ testID }: { readonly testID?: string }) {
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" testID={testID} style={styles.end}>
      <Image
        source={SHELF_SKULL}
        style={[
          styles.image,
          {
            width: SHELF_SKULL_WIDTH,
            // Maintain aspect ratio; the image is 1008x1276, ratio ~0.79
            height: SHELF_SKULL_WIDTH / 0.79,
          },
        ]}
        resizeMode="contain"
        testID="niche-shelf-skull"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  // Align to the bottom end of the niche row
  end: { flexGrow: 0, flexShrink: 0, alignSelf: 'flex-end' },
  image: {
    // Add subtle shadow to match the original drop-shadow effect
    shadowColor: 'rgba(0,0,0,0.55)',
    shadowOffset: { width: 4, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    marginLeft: -2,
  },
});
