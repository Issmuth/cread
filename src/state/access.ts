/**
 * `access` v2: Reduce motion, Larger buttons, Read quiz questions aloud (78.1, 71.1, 73.1, 43.7).
 * v2 (user, 4 Dec): a Checkpoint is no longer read aloud unasked; its speaker button reads it, and the
 * setting is off until the reader turns it on.
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import type { StoreSchema } from './envelope';
import { isBoolean, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export interface AccessState {
  reduceMotion: boolean;
  largerButtons: boolean;
  readQuizAloud: boolean;
}

export const accessSchema: StoreSchema<AccessState> = {
  key: 'cread.access',
  version: 2,
  defaults: { reduceMotion: false, largerButtons: false, readQuizAloud: false },
  migrations: {
    1: (state) => ({ ...(isRecord(state) ? state : {}), readQuizAloud: false }),
  },
  isValid: (state): state is AccessState =>
    isRecord(state) &&
    isBoolean(state.reduceMotion) &&
    isBoolean(state.largerButtons) &&
    isBoolean(state.readQuizAloud),
};

export const useAccessStore = createPersistedStore(accessSchema, appKeyValueStore);
