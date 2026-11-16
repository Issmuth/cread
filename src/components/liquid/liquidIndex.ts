/**
 * Each Liquid_Element's place among its kind on its screen, which picks its seed (`liquidSeed`).
 *
 * `liquid.js` numbers the elements in document order: `.btn-coal, .btn-sm.coal` together,
 * `.bar, .groove` together, then `.candle`. `CreadScreen` holds one counter per screen; a host
 * (Button, ProgressBar, Track, Candle) takes its number once, at its first render, which React runs
 * in document order. The host stays mounted in both themes, so its number does not change when the
 * Spooky_Theme comes and goes. Outside a screen (a test, a sheet) every element is number 0.
 */
import { createContext, createElement, useContext, useState, type ReactNode } from 'react';

import type { LiquidKind } from '@/engines/liquidElement';

export type LiquidGroup = 'button' | 'bar' | 'candle';

export function liquidGroup(kind: LiquidKind): LiquidGroup {
  if (kind === 'button' || kind === 'small') return 'button';
  if (kind === 'bar' || kind === 'groove') return 'bar';
  return 'candle';
}

export interface LiquidCounter {
  readonly next: (group: LiquidGroup) => number;
}

export function createLiquidCounter(): LiquidCounter {
  const counts: Record<LiquidGroup, number> = { button: 0, bar: 0, candle: 0 };
  return {
    next: (group) => {
      const n = counts[group];
      counts[group] = n + 1;
      return n;
    },
  };
}

const LiquidIndexContext = createContext<LiquidCounter | null>(null);

export function LiquidIndexProvider({ children }: { readonly children: ReactNode }) {
  const [counter] = useState(createLiquidCounter);
  return createElement(LiquidIndexContext.Provider, { value: counter }, children);
}

export function useLiquidIndex(kind: LiquidKind): number {
  const counter = useContext(LiquidIndexContext);
  const [index] = useState(() => (counter === null ? 0 : counter.next(liquidGroup(kind))));
  return index;
}
