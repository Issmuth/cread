/**
 * `dailyParts` v1: the morning time of the Daily parts notification (UI review). Which books have
 * Daily parts on is the Repository_Layer's (it follows the reader across devices); the notification
 * itself is this device's, so its time is kept here.
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import type { StoreSchema } from './envelope';
import { isOneOf, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

/** The morning times offered for today's part, 24-hour local time. */
export const DAILY_PART_TIMES = ['07:00', '08:00', '09:00'] as const;
export type DailyPartTime = (typeof DAILY_PART_TIMES)[number];

export interface DailyPartsState {
  morning: DailyPartTime;
}

export const dailyPartsSchema: StoreSchema<DailyPartsState> = {
  key: 'cread.dailyParts',
  version: 1,
  defaults: { morning: '08:00' },
  migrations: {},
  isValid: (state): state is DailyPartsState => isRecord(state) && isOneOf(DAILY_PART_TIMES)(state.morning),
};

export const useDailyPartsStore = createPersistedStore(dailyPartsSchema, appKeyValueStore);
