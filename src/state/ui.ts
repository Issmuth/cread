/**
 * `ui` v2: the day the Lapsed_Screen last showed (28.15), the Kept_Photo file (22.7, 22.13) and whether
 * the Kept_Photo takes the Spooky_Theme's toned look (v1 had no choice and always toned it).
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';
import type { ISODate } from '@/domain/time';

import type { StoreSchema } from './envelope';
import { isBoolean, isIsoDate, isNonEmptyString, isNullable, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export interface UiState {
  lapsedShownFor: ISODate | null;
  /** File URI of the 192 × 192 JPEG Kept_Photo, or `null` when none is kept. */
  keptPhotoPath: string | null;
  /** Whether the Kept_Photo is toned after dark (`.spooky.me-photo span.av.face{filter:sepia(.8)…}`). */
  keptPhotoToned: boolean;
}

const isDateOrNull = isNullable(isIsoDate);
const isPathOrNull = isNullable(isNonEmptyString);

export const uiSchema: StoreSchema<UiState> = {
  key: 'cread.ui',
  version: 2,
  defaults: { lapsedShownFor: null, keptPhotoPath: null, keptPhotoToned: true },
  migrations: {
    1: (state) => ({ ...(isRecord(state) ? state : {}), keptPhotoToned: true }),
  },
  isValid: (state): state is UiState =>
    isRecord(state) &&
    isDateOrNull(state.lapsedShownFor) &&
    isPathOrNull(state.keptPhotoPath) &&
    isBoolean(state.keptPhotoToned),
};

export const useUiStore = createPersistedStore(uiSchema, appKeyValueStore);
