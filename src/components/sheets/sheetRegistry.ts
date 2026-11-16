/**
 * Sheet registry (16.10): the Bottom_Sheets open on the focused screen, the latest opened on top.
 *
 * The Android back handler (task 7.2, or `useSheetBackHandler`) calls `closeTopSheet()` before it
 * navigates: while a sheet is open the press closes it and keeps the screen, so leaving the screen
 * takes a second press. `useAnySheetOpen()` lets the screen frame hide its content and Tab_Bar from
 * screen readers on Android while a sheet is open (18.5).
 *
 * The core is plain TypeScript; the hooks use React only (no React Native import).
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';

export type SheetClose = () => void;

export interface SheetRegistry {
  /** Records an open sheet on top of the others; returns its id. */
  readonly add: (close: SheetClose) => number;
  /** Forgets a sheet (closed, or its screen lost focus). Unknown ids are ignored. */
  readonly remove: (id: number) => void;
  /** Closes the top sheet and forgets it; false when no sheet is open. */
  readonly closeTop: () => boolean;
  readonly isOpen: () => boolean;
  readonly count: () => number;
  /** Called after every add and remove. */
  readonly subscribe: (listener: () => void) => () => void;
}

export function createSheetRegistry(): SheetRegistry {
  const entries: { readonly id: number; readonly close: SheetClose }[] = [];
  const listeners = new Set<() => void>();
  let nextId = 1;
  const notify = () => listeners.forEach((listener) => listener());

  return {
    add: (close) => {
      const id = nextId++;
      entries.push({ id, close });
      notify();
      return id;
    },
    remove: (id) => {
      const index = entries.findIndex((entry) => entry.id === id);
      if (index === -1) return;
      entries.splice(index, 1);
      notify();
    },
    closeTop: () => {
      // Forgotten before its close runs, so a second back press always reaches the navigator.
      const top = entries.pop();
      if (top === undefined) return false;
      notify();
      top.close();
      return true;
    },
    isOpen: () => entries.length > 0,
    count: () => entries.length,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The app's one registry. */
export const sheetRegistry = createSheetRegistry();

/** For the Android back handler: closes the open Bottom_Sheet and returns true, or returns false. */
export function closeTopSheet(): boolean {
  return sheetRegistry.closeTop();
}

/** Keeps a sheet in the registry while `active` (open on the focused screen). */
export function useSheetEntry(active: boolean, close: SheetClose, registry: SheetRegistry = sheetRegistry): void {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  }, [close]);

  useEffect(() => {
    if (!active) return;
    const id = registry.add(() => latest.current());
    return () => registry.remove(id);
  }, [active, registry]);
}

/** True while any Bottom_Sheet is open on the focused screen. */
export function useAnySheetOpen(registry: SheetRegistry = sheetRegistry): boolean {
  return useSyncExternalStore(registry.subscribe, registry.isOpen, registry.isOpen);
}
