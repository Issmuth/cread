/**
 * The sheet layer of a screen: where a `BottomSheet` is drawn wherever in the screen's content it is
 * declared. A sheet declared inside the scroll content would scroll with it and lie under the
 * Tab_Bar; `CreadScreen` draws this layer over its content and bar instead, so a sheet always rises
 * from the foot of the screen and covers everything under it (`.sheet { position: absolute; inset:
 * auto 0 0 0; z-index: 8 }` is relative to the phone, not to the scroll).
 *
 * The layer is a small store the screen holds: a sheet puts its drawing in it after each render, and
 * only the layer re-renders, not the screen around it.
 */
import { createContext, Fragment, useContext, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

export interface SheetLayerStore {
  set(id: string, node: ReactNode): void;
  remove(id: string): void;
  subscribe(listener: () => void): () => void;
  snapshot(): readonly (readonly [string, ReactNode])[];
}

export function createSheetLayerStore(): SheetLayerStore {
  const nodes = new Map<string, ReactNode>();
  const listeners = new Set<() => void>();
  let entries: readonly (readonly [string, ReactNode])[] = [];
  const changed = () => {
    entries = [...nodes.entries()];
    for (const l of listeners) l();
  };
  return {
    set(id, node) {
      nodes.set(id, node);
      changed();
    },
    remove(id) {
      if (nodes.delete(id)) changed();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    snapshot: () => entries,
  };
}

const SheetLayerContext = createContext<SheetLayerStore | null>(null);

export const SheetLayerProvider = SheetLayerContext.Provider;

/** Draws the sheets of the screen's store, in the order they were declared. */
export function SheetLayer({ store }: { readonly store: SheetLayerStore }) {
  const entries = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  return entries.map(([id, node]) => <Fragment key={id}>{node}</Fragment>);
}

let nextId = 0;

/**
 * Puts `node` in the screen's sheet layer and returns null, or returns `node` itself outside a screen
 * (a component test, the gallery's own frames), where it is drawn in place.
 */
export function useSheetLayer(node: ReactNode): ReactNode {
  const store = useContext(SheetLayerContext);
  const [id] = useState(() => `sheet-${(nextId += 1)}`);
  useLayoutEffect(() => {
    if (store !== null) store.set(id, node);
  });
  useLayoutEffect(() => {
    if (store === null) return;
    return () => store.remove(id);
  }, [store, id]);
  return store === null ? node : null;
}
