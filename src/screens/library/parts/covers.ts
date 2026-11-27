/**
 * Cover images and the Content_Variant for the Library group's screens.
 *
 * A cover is resolved by `coverImage` (data/assets/bookImages): a bundled catalogue image, a picture
 * the User took or attached (57.8), or one a backend serves. The Content_Variant follows the theme:
 * the `.only-night` lists in the Spooky_Theme, the day ones otherwise (5.6, 5.7).
 */
import type { ImageSourcePropType } from 'react-native';

import { coverImage } from '@/data/assets/bookImages';
import type { ContentVariant, CoverRef } from '@/domain';
import { useTheme } from '@/theme/ThemeProvider';

export function coverSource(cover: CoverRef | undefined): ImageSourcePropType | undefined {
  return coverImage(cover);
}

export function useContentVariant(): ContentVariant {
  return useTheme().name === 'spooky' ? 'night' : 'day';
}
