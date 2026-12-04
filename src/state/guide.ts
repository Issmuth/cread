/**
 * `guide` v1: which of the Guide's tips have shown (`src/guide/tours.ts` step ids) and whether the
 * reader turned the tips off in Settings. Kept on the phone: a reader who signs in again knows the
 * app, and deleting the account starts it over (with the other stores).
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import type { StoreSchema } from './envelope';
import { isBoolean, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export interface GuideState {
  /** Step ids of the tips already shown, in the order they showed. */
  seen: string[];
  /** The reader turned the tips off. */
  off: boolean;
}

const isIdList = (v: unknown): v is string[] => Array.isArray(v) && v.every((id) => typeof id === 'string');

export const guideSchema: StoreSchema<GuideState> = {
  key: 'cread.guide',
  version: 1,
  defaults: { seen: [], off: false },
  migrations: {},
  isValid: (state): state is GuideState => isRecord(state) && isIdList(state.seen) && isBoolean(state.off),
};

export const useGuideStore = createPersistedStore(guideSchema, appKeyValueStore);

/** Adds `ids` to the tips seen. */
export function markGuideSeen(ids: readonly string[]): void {
  const { seen, update } = useGuideStore.getState();
  const fresh = ids.filter((id) => !seen.includes(id));
  if (fresh.length > 0) update({ seen: [...seen, ...fresh] });
}
