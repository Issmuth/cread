/**
 * Zustand stores persisted through the KeyValueStore in versioned envelopes (78.2 to 78.5).
 *
 * Reads and writes use the store's sync calls, so `persist` hydrates while the store is created
 * and every store is loaded before the first screen renders. Storage errors never escape: an
 * unreadable store starts from its defaults with the error logged, and still counts as hydrated.
 */
import { create, type Mutate, type StoreApi, type UseBoundStore } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';

import type { KeyValueStore } from '@/data/keyValueStore';

import { decodeEnvelope, encodeEnvelope, pickFields, type StoreSchema } from './envelope';

export type StoreErrorLogger = (message: string, error: unknown) => void;

export const logStoreError: StoreErrorLogger = (message, error) => {
  console.error(`[Local_Store] ${message}`, error);
};

export interface StoreActions<T extends object> {
  /** Merges `patch` into the state and saves it. */
  update: (patch: Partial<T>) => void;
  /** Puts the state back to its defaults and saves it. */
  reset: () => void;
}

export type PersistedStore<T extends object> = UseBoundStore<
  Mutate<StoreApi<T & StoreActions<T>>, [['zustand/persist', T]]>
>;

/** Reads one store from `kv`; `null` means "start from defaults". Migrated states are saved back. */
export function readStore<T extends object>(
  schema: StoreSchema<T>,
  kv: KeyValueStore,
  log: StoreErrorLogger = logStoreError
): T | null {
  let raw: string | null;
  try {
    raw = kv.getItemSync(schema.key);
  } catch (error) {
    log(`could not read "${schema.key}", starting from defaults`, error);
    return null;
  }
  if (raw === null) return null;
  const result = decodeEnvelope(schema, raw);
  if (!result.ok) {
    log(`could not load "${schema.key}", starting from defaults`, result.error);
    return null;
  }
  if (result.fromVersion !== schema.version) writeStore(schema, kv, result.state, log);
  return result.state;
}

export function writeStore<T extends object>(
  schema: StoreSchema<T>,
  kv: KeyValueStore,
  state: T,
  log: StoreErrorLogger = logStoreError
): void {
  try {
    kv.setItemSync(schema.key, encodeEnvelope(schema, state));
  } catch (error) {
    log(`could not save "${schema.key}"`, error);
  }
}

function envelopeStorage<T extends object>(
  schema: StoreSchema<T>,
  kv: KeyValueStore,
  log: StoreErrorLogger
): PersistStorage<T> {
  return {
    getItem: () => {
      const state = readStore(schema, kv, log);
      return state === null ? null : { state, version: schema.version };
    },
    setItem: (_name, value) => writeStore(schema, kv, value.state, log),
    removeItem: () => {
      try {
        kv.removeItemSync(schema.key);
      } catch (error) {
        log(`could not remove "${schema.key}"`, error);
      }
    },
  };
}

export function createPersistedStore<T extends object>(
  schema: StoreSchema<T>,
  kv: KeyValueStore,
  log: StoreErrorLogger = logStoreError
): PersistedStore<T> {
  const normalize = schema.normalize ?? ((state: T) => state);
  return create<T & StoreActions<T>>()(
    persist(
      (set, get) => ({
        ...schema.defaults,
        update: (patch) => {
          const next = normalize({ ...pickFields(schema, get()), ...patch });
          set(next as Partial<T & StoreActions<T>>);
        },
        reset: () => set({ ...schema.defaults } as Partial<T & StoreActions<T>>),
      }),
      {
        name: schema.key,
        version: schema.version,
        storage: envelopeStorage(schema, kv, log),
        partialize: (state) => pickFields(schema, state),
      }
    )
  );
}
