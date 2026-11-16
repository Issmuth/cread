/**
 * What the Liquid_Renderer reads besides the element itself:
 * - `useAppActive()`: false while the Cread_App is in the background (70.14);
 * - the viewport: a scroll position the screen's scroll area publishes, so each element checks
 *   whether it lies inside the visible area plus 60 pt when the content moves (70.5, 70.15);
 * - the session's drawing quality, one for every element, lowered and never raised (70.9).
 */
import { createContext, createElement, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import type { LiquidQualityState } from '@/engines/liquidElement';

function subscribeAppState(onChange: () => void): () => void {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function appActive(): boolean {
  return AppState.currentState !== 'background';
}

export function useAppActive(): boolean {
  return useSyncExternalStore(subscribeAppState, appActive, appActive);
}

const LiquidViewportContext = createContext<SharedValue<number> | null>(null);

/**
 * Wrap a scroll area's content and hand it the scroll offset (for example from
 * `useScrollOffset`), so its Liquid_Elements mount and unmount their canvases as they scroll.
 */
export function LiquidViewportProvider({ offset, children }: { readonly offset: SharedValue<number>; readonly children: ReactNode }) {
  return createElement(LiquidViewportContext.Provider, { value: offset }, children);
}

export function useLiquidViewport(): SharedValue<number> | null {
  return useContext(LiquidViewportContext);
}

export interface LiquidQualityValues {
  /** The slow-frame count and smoothed frame time; created on the UI thread at the first frame. */
  readonly store: SharedValue<LiquidQualityState | null>;
  /** The quality now: 1, then 0.75, then 0.55. */
  readonly quality: SharedValue<number>;
}

let quality: LiquidQualityValues | null = null;

export function liquidQuality(): LiquidQualityValues {
  quality ??= { store: makeMutable<LiquidQualityState | null>(null), quality: makeMutable(1) };
  return quality;
}
