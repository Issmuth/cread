/**
 * `ui` v3: the day the Lapsed_Screen last showed (28.15), the Kept_Photo file (22.7, 22.13) and whether
 * the Kept_Photo takes the Spooky_Theme's toned look (v1 had no choice and always toned it), and the
 * last chapter of each book whose Chapter_Done_Screen has shown (v3: it shows once a chapter, device
 * review 30 Nov, not again when the reader turns back and crosses the chapter's end a second time).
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
  /** Book id to the highest chapter number whose Chapter_Done_Screen has shown. */
  chaptersDone: Record<string, number>;
}

const isDateOrNull = isNullable(isIsoDate);
const isPathOrNull = isNullable(isNonEmptyString);
const isChapterMap = (v: unknown): v is Record<string, number> =>
  isRecord(v) && Object.values(v).every((n) => typeof n === 'number' && Number.isFinite(n));

export const uiSchema: StoreSchema<UiState> = {
  key: 'cread.ui',
  version: 3,
  defaults: { lapsedShownFor: null, keptPhotoPath: null, keptPhotoToned: true, chaptersDone: {} },
  migrations: {
    1: (state) => ({ ...(isRecord(state) ? state : {}), keptPhotoToned: true }),
    2: (state) => ({ ...(isRecord(state) ? state : {}), chaptersDone: {} }),
  },
  isValid: (state): state is UiState =>
    isRecord(state) &&
    isDateOrNull(state.lapsedShownFor) &&
    isPathOrNull(state.keptPhotoPath) &&
    isBoolean(state.keptPhotoToned) &&
    isChapterMap(state.chaptersDone),
};

export const useUiStore = createPersistedStore(uiSchema, appKeyValueStore);
