/**
 * Hydration gating (78.5). The stores read the KeyValueStore synchronously, so they are normally
 * hydrated when this module loads; the hook still waits for every store, so a slower storage path
 * or a later `rehydrate()` keeps the first screen from rendering with defaults.
 */
import { useSyncExternalStore } from 'react';

import { useAccessStore } from './access';
import { useAidsStore } from './aids';
import { useOnboardingStore } from './onboarding';
import { useSessionStore } from './session';
import { useThemeStore } from './theme';
import { useUiStore } from './ui';

interface HydratingStore {
  persist: {
    hasHydrated: () => boolean;
    onHydrate: (listener: () => void) => () => void;
    onFinishHydration: (listener: () => void) => () => void;
    rehydrate: () => Promise<void>;
  };
}

export const PERSISTED_STORES: readonly HydratingStore[] = [
  useSessionStore,
  useOnboardingStore,
  useThemeStore,
  useAidsStore,
  useAccessStore,
  useUiStore,
];

export function storesHydrated(stores: readonly HydratingStore[] = PERSISTED_STORES): boolean {
  return stores.every((store) => store.persist.hasHydrated());
}

function subscribe(listener: () => void): () => void {
  const unsubscribers = PERSISTED_STORES.flatMap((store) => [
    store.persist.onHydrate(listener),
    store.persist.onFinishHydration(listener),
  ]);
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

const snapshot = () => storesHydrated();

/** True once every persisted store has loaded. */
export function useStoresHydrated(): boolean {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Reloads every store from the KeyValueStore. */
export async function rehydrateStores(): Promise<void> {
  await Promise.all(PERSISTED_STORES.map((store) => store.persist.rehydrate()));
}
