/**
 * Cover images and the Content_Variant for the Library group's screens.
 *
 * A catalogue cover is the bundled image of its key (`img/<key>.<x>` in app.js); a photo cover is the
 * picture the User took or attached (57.8). The Content_Variant follows the theme: the `.only-night`
 * lists in the Spooky_Theme, the day ones otherwise (5.6, 5.7).
 */
import type { ImageSourcePropType } from 'react-native';

import { COVERS, isCoverKey } from '@/data/assets/covers';
import type { ContentVariant, CoverRef } from '@/domain';
import { useTheme } from '@/theme/ThemeProvider';

export function coverSource(cover: CoverRef | undefined): ImageSourcePropType | undefined {
  if (cover === undefined) return undefined;
  if (cover.kind === 'photo') return { uri: cover.uri };
  return isCoverKey(cover.key) ? COVERS[cover.key] : undefined;
}

export function useContentVariant(): ContentVariant {
  return useTheme().name === 'spooky' ? 'night' : 'day';
}
