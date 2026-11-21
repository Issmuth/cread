/**
 * Choosing a lit seal image of the Seal_Image_Set (8.6, 8.8, 11.4). Pure: no React import.
 *
 * Each emblem is baked in the three `WAX` tones, four ragged-edge variants (warp seeds 3, 10, 17, 24)
 * and two sizes (`.seal` 60 pt, `.seal.sm` 46 pt). A grid of seals walks the variants by position,
 * `variantIndex = position mod 4`, as `waxFilter`'s variant loop in app.js does, so neighbours differ.
 *
 * The other waxes are drawn from a baked one through a colour filter rather than baked themselves:
 * each baked tone is about 15 MB of images. The filters keep the wax's own light and relief, and were
 * chosen against the baked seals for the muted colours real sealing wax comes in.
 */
import type { FilterFunction } from 'react-native';

import type { SealTone } from '@/domain';

import { SEAL_EMBLEMS, SEAL_IMAGES, type SealEmblem } from './generated/sealImages';

/** `.seal` (60 × 60 pt, 25 pt emblem) or `.seal.sm` (46 × 46 pt, 19 pt emblem). */
export type SealSize = 'md' | 'sm';

/** The number of ragged-edge variants (8.8). */
export const SEAL_VARIANTS = 4;

/** `filter` region of `waxFilter`: 170 % of the seal's width and height, centred on it (11.4). */
export const SEAL_IMAGE_SCALE = 1.7;

const EMBLEM_SET: ReadonlySet<string> = new Set(SEAL_EMBLEMS);

export function isSealEmblem(name: string): name is SealEmblem {
  return EMBLEM_SET.has(name);
}

/** `position mod 4`, also for a negative or fractional position (floored first). */
export function sealVariantIndex(position: number): number {
  const p = Math.floor(position);
  return ((p % SEAL_VARIANTS) + SEAL_VARIANTS) % SEAL_VARIANTS;
}

/** The tones the Seal_Image_Set is baked in. */
export type BakedSealTone = 'red' | 'gold' | 'moss';

export interface SealToneLook {
  /** The baked images the seal is drawn from. */
  readonly baked: BakedSealTone;
  /** The colour filter that turns them to this wax, in order; none for a baked tone. */
  readonly filter: readonly FilterFunction[];
}

export const SEAL_TONE_LOOK: Readonly<Record<SealTone, SealToneLook>> = {
  red: { baked: 'red', filter: [] },
  gold: { baked: 'gold', filter: [] },
  moss: { baked: 'moss', filter: [] },
  navy: { baked: 'red', filter: [{ hueRotate: '215deg' }, { saturate: 0.6 }, { brightness: 0.72 }] },
  plum: { baked: 'red', filter: [{ hueRotate: '295deg' }, { saturate: 0.5 }, { brightness: 0.7 }] },
  teal: { baked: 'moss', filter: [{ hueRotate: '55deg' }, { saturate: 0.7 }, { brightness: 0.8 }] },
  silver: { baked: 'gold', filter: [{ saturate: 0 }] },
  ebony: { baked: 'red', filter: [{ saturate: 0.12 }, { brightness: 0.42 }] },
  ivory: { baked: 'gold', filter: [{ saturate: 0.25 }, { brightness: 1.2 }] },
};

/** `<emblem>-<baked tone>-<variant>[-sm]`: the image's base name in assets/seals/. */
export function sealImageKey(emblem: SealEmblem, tone: SealTone, variantIndex: number, size: SealSize): string {
  const suffix = size === 'sm' ? '-sm' : '';
  return `${emblem}-${SEAL_TONE_LOOK[tone].baked}-${sealVariantIndex(variantIndex)}${suffix}`;
}

/** The bundled image for a key, or `undefined` when the set has no such image. */
export function sealImageSource(key: string): number | undefined {
  return SEAL_IMAGES[key]?.();
}
