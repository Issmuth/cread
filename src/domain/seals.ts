/** Wax_Seals (Requirements 11, 62). Seal names and rule texts are Copy_Table entries keyed by `SealId`. */
import type { IconRef } from './common';
import type { SealId } from './ids';

/** The wax colour of a pressed seal (`.seal`, `.seal.gold`, `.seal.moss`). */
/** The wax a seal presses in: the three baked tones, then the ones drawn from them (UI review, screen 49). */
export type SealTone = 'red' | 'gold' | 'moss' | 'navy' | 'plum' | 'teal' | 'silver' | 'ebony' | 'ivory';

/** The six families of the Seals_Screen, in screen order (62.1). */
export type SealFamily = 'streak' | 'books' | 'races' | 'club' | 'words' | 'exchange';
export const SEAL_FAMILIES: readonly SealFamily[] = ['streak', 'books', 'races', 'club', 'words', 'exchange'];

/** A seal as a badge: its emblem, its wax and whether it is pressed (unpressed draws as `.seal.off`). */
export interface SealBadge {
  id: SealId;
  emblem: IconRef;
  tone: SealTone;
  pressed: boolean;
}

/** A seal with the User's progress toward it, "{a}/{z}" (62.2, 62.5). */
export interface Seal extends SealBadge {
  family: SealFamily;
  progress: number;
  target: number;
}
