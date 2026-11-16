/**
 * Rarity_Gate (Requirement 67.9, 67.10): the `rare()` of `spooky.js` (line 156).
 *
 * An effect of a kind happens with probability `p`; once it happens, that kind holds a
 * quiet spell of random length between `quietMin` and `quietMax` during which no effect
 * of the kind happens anywhere in the app. Times are milliseconds, as in the Prototype
 * (`rare('spiders', .3, 30000, 75000)`).
 *
 * Pure: the random source and the clock come in through `createGate`, so tests can drive both.
 */
import type { Rng } from './rng';

/** The kinds of occasional effect the Spooky_Layer asks for (67.11 to 67.13). */
export type RareKind = 'spiders' | 'dust';

export interface GateDeps {
  /** Numbers in [0, 1). The Prototype uses `Math.random`. */
  rng: Rng;
  /** The current time in milliseconds. */
  now: () => number;
}

export interface RarityGate {
  /**
   * Whether an effect of `kind` happens now. False while the kind is in a quiet spell, or
   * when the draw is at or above `p`. On success the kind goes quiet until
   * `now + quietMin + rng() * (quietMax - quietMin)`.
   */
  ask(kind: RareKind, p: number, quietMin: number, quietMax: number): boolean;
  /** The end of the kind's current quiet spell (0 when it has never gone quiet). */
  quietUntil(kind: RareKind): number;
}

export function createGate({ rng, now }: GateDeps): RarityGate {
  const gates: Partial<Record<RareKind, number>> = {};
  return {
    ask(kind, p, quietMin, quietMax) {
      const t = now();
      // The Prototype fails on `Math.random() > p`; the design's contract fails on a draw at
      // or above p (Property 30). The draw order is the Prototype's: no draw while quiet.
      if (t < (gates[kind] ?? 0) || rng() >= p) return false;
      gates[kind] = t + quietMin + rng() * (quietMax - quietMin);
      return true;
    },
    quietUntil(kind) {
      return gates[kind] ?? 0;
    },
  };
}

/** The one app-wide gate (67.9): a quiet spell holds on every screen at once. */
export const rarityGate: RarityGate = createGate({ rng: () => Math.random(), now: () => Date.now() });
