/** `ui` v1: the day the Lapsed_Screen last showed (28.15) and the Kept_Photo file (22.7, 22.13). */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';
import type { ISODate } from '@/domain/time';

import type { StoreSchema } from './envelope';
import { isIsoDate, isNonEmptyString, isNullable, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export interface UiState {
  lapsedShownFor: ISODate | null;
  /** File URI of the 192 × 192 JPEG Kept_Photo, or `null` when none is kept. */
  keptPhotoPath: string | null;
}

const isDateOrNull = isNullable(isIsoDate);
const isPathOrNull = isNullable(isNonEmptyString);

export const uiSchema: StoreSchema<UiState> = {
  key: 'cread.ui',
  version: 1,
  defaults: { lapsedShownFor: null, keptPhotoPath: null },
  migrations: {},
  isValid: (state): state is UiState =>
    isRecord(state) && isDateOrNull(state.lapsedShownFor) && isPathOrNull(state.keptPhotoPath),
};

export const useUiStore = createPersistedStore(uiSchema, appKeyValueStore);
