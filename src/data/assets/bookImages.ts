/**
 * The one place a book picture reference becomes an image source, for covers and spines alike: a
 * picture bundled with the app by catalogue key, one the User took or attached, or one the backend
 * serves at a URL (UI review, 27 Nov 2026). A bundled key the build does not have gives undefined,
 * so the caller falls back as it would for a book with no picture.
 */
import type { ImageSourcePropType } from 'react-native';

import type { CoverRef, SpineImageRef } from '@/domain';

import { COVERS, isCoverKey } from './covers';
import { isSpineKey, SPINES } from './spines';

export function coverImage(cover: CoverRef | undefined): ImageSourcePropType | undefined {
  if (cover === undefined) return undefined;
  if (cover.kind !== 'catalogue') return { uri: cover.uri };
  return isCoverKey(cover.key) ? COVERS[cover.key] : undefined;
}

export function spineImage(spine: SpineImageRef | undefined): ImageSourcePropType | undefined {
  if (spine === undefined) return undefined;
  if (spine.kind === 'url') return { uri: spine.uri };
  return isSpineKey(spine.key) ? SPINES[spine.key] : undefined;
}
