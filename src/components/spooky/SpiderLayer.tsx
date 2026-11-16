/**
 * The spiders of one screen, in its haunt layer after the dust (Requirement 67.2 to 67.8).
 *
 * `castSpiders` sets them down from the screen's seeded generator as `build()` does (`WANTS`, or the
 * screen's roll). While the screen's Spooky_Layer is live, every actor's clock ticks each 350 ms in
 * the order they were set down, and each touch the frame reports is measured against every actor
 * before any of them reacts (`loop()` in design/spooky.js). Under the Motion_Policy no spider is
 * drawn (71.3: `.spooky.calm :is(.dangle,.crawl,.sit) { display: none }`).
 */
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';

import { ACTOR_TICK_MS, castSpiders } from '@/engines/spiders';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { Crawler } from './Crawler';
import { Dangler } from './Dangler';
import { Sitter } from './Sitter';
import type { SpookyLayerState } from './spookyContext';
import type { SpiderActor } from './useSpiderActor';

export interface SpiderLayerProps {
  readonly state: SpookyLayerState;
  /** The screen's height, for the crawler's path. */
  readonly height: number;
}

export const SpiderLayer = memo(function SpiderLayer({ state, height }: SpiderLayerProps) {
  const { scene, live, trembleWeb, subscribeTouch } = state;
  const calm = useMotionPolicy();
  const cast = useMemo(() => castSpiders(scene, height), [scene, height]);
  const actors = useRef<(SpiderActor | null)[]>([]);

  const register = useCallback((index: number, actor: SpiderActor) => {
    actors.current[index] = actor;
    return () => {
      if (actors.current[index] === actor) actors.current[index] = null;
    };
  }, []);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      const now = Date.now();
      for (const actor of actors.current) actor?.tick(now);
    }, ACTOR_TICK_MS);
    return () => clearInterval(timer);
  }, [live, cast]);

  useEffect(() => {
    if (!live) return;
    return subscribeTouch((x, y, now) => {
      const awake = actors.current.filter((a): a is SpiderActor => a !== null);
      const near = awake.map((a) => a.senses(x, y));
      awake.forEach((a, i) => {
        if (near[i]) a.react(now);
      });
    });
  }, [live, subscribeTouch, cast]);

  const trembleMain = useCallback(() => trembleWeb(0), [trembleWeb]);

  if (calm) return null;
  return (
    <>
      {cast.brains.map((brain, i) => {
        switch (brain.behavior) {
          case 'dangler':
            return <Dangler key={i} index={i} brain={brain} register={register} live={live} />;
          case 'crawler':
            return <Crawler key={i} index={i} brain={brain} register={register} live={live} />;
          case 'sitter':
            return <Sitter key={i} index={i} brain={brain} register={register} live={live} width={scene.width} trembleWeb={trembleMain} />;
        }
      })}
    </>
  );
});
