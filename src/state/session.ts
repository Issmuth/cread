/** `session` v1: signed in and onboarding finished (78.1, 21.4, 21.5, 21.7, 25.3). */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import type { StoreSchema } from './envelope';
import { isBoolean, isNullable, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export interface SessionState {
  signedIn: boolean;
  onboardingDone: boolean;
  /** The account's email, or `null` while signed out. */
  email: string | null;
}

const isEmail = isNullable((value: unknown): value is string => typeof value === 'string');

export const sessionSchema: StoreSchema<SessionState> = {
  key: 'cread.session',
  version: 1,
  defaults: { signedIn: false, onboardingDone: false, email: null },
  migrations: {},
  isValid: (state): state is SessionState =>
    isRecord(state) &&
    isBoolean(state.signedIn) &&
    isBoolean(state.onboardingDone) &&
    isEmail(state.email),
};

export const useSessionStore = createPersistedStore(sessionSchema, appKeyValueStore);
