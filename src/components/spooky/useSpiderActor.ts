/**
 * Every moving thing is an actor (design/spooky.js, line 92): `tick()` is its own slow clock and
 * `react()` is what it does when a touch comes within `reach` of the point it senses with. This hook
 * joins a spider's brain (src/engines/spiders.ts, which decides) to its body (shared values, which
 * move on the UI thread), and registers the actor with its screen's `SpiderLayer`, which runs the
 * clocks in the Prototype's order and measures every actor before any of them acts.
 */
import { useEffect, useMemo } from 'react';

import { useSpiderGait, type SpiderGait } from './useSpiderGait';

export interface SpiderActor {
  /** Whether a touch at (`x`, `y`) comes within the spider's reach, measured where it is now. */
  senses(x: number, y: number): boolean;
  tick(now: number): void;
  react(now: number): void;
}

/** Puts actor `index` on its screen's roll; returns the function that takes it off. */
export type RegisterActor = (index: number, actor: SpiderActor) => () => void;

interface Brain<M> {
  tick(now: number): M | null;
  react(now: number): M | null;
}

export interface SpiderActorConfig<M> {
  readonly index: number;
  readonly register: RegisterActor;
  /** The screen's Spooky_Layer is live; when it is not, the legs stand still. */
  readonly live: boolean;
  readonly brain: Brain<M>;
  /** Measures the body's current, possibly moving, position. Stable across renders. */
  readonly senses: (x: number, y: number) => boolean;
  /** Moves the body as the brain decided, stepping the legs. Stable across renders. */
  readonly apply: (move: M, gait: SpiderGait) => void;
}

export function useSpiderActor<M>({ index, register, live, brain, senses, apply }: SpiderActorConfig<M>): SpiderGait {
  const gait = useSpiderGait(live);

  const actor = useMemo<SpiderActor>(
    () => ({
      senses,
      tick(now) {
        const move = brain.tick(now);
        if (move !== null) apply(move, gait);
      },
      react(now) {
        const move = brain.react(now);
        if (move !== null) apply(move, gait);
      },
    }),
    [brain, senses, apply, gait],
  );

  useEffect(() => register(index, actor), [register, index, actor]);

  useEffect(() => {
    if (!live) gait.halt();
  }, [live, gait]);

  return gait;
}
