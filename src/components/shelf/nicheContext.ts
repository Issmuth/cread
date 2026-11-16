/**
 * What a Niche tells the objects standing in it: its height class (`.short`, `.home`), whether it is a
 * Shelf_Screen Covers plank (`.bookcase.full .niche.covers`), whether it is ended by the Spooky_Theme
 * bookend (`.niche.ended`, 68.5), and where to report each object's start for the snap offsets (13.2).
 */
import { createContext, useCallback, useContext, useEffect, useId } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/** `.niche` (176 pt), `.niche.short` (170 pt), `.niche.home` (166 pt, Faceout covers 122 pt). */
export type NicheVariant = 'tall' | 'short' | 'home';

export interface NicheItemRegistry {
  /** The object's left edge in the row's content, in pt. */
  readonly set: (id: string, x: number) => void;
  readonly remove: (id: string) => void;
}

export interface NicheContextValue {
  readonly variant: NicheVariant;
  readonly covers: boolean;
  readonly ended: boolean;
  /** Present on a Niche that scrolls. */
  readonly registry: NicheItemRegistry | null;
}

export const NicheContext = createContext<NicheContextValue | null>(null);

export function useNiche(): NicheContextValue | null {
  return useContext(NicheContext);
}

/** `onLayout` for a Spine, Faceout or add slot standing directly in a Niche's row; undefined elsewhere. */
export function useNicheItem(): ((e: LayoutChangeEvent) => void) | undefined {
  const registry = useNiche()?.registry ?? null;
  const id = useId();
  useEffect(() => (registry === null ? undefined : () => registry.remove(id)), [registry, id]);
  const onLayout = useCallback((e: LayoutChangeEvent) => registry?.set(id, e.nativeEvent.layout.x), [registry, id]);
  return registry === null ? undefined : onLayout;
}
