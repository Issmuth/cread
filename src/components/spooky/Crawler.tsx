/**
 * A spider walking the edge of the screen in bursts (`.crawl`, `addCrawler()` in design/spooky.js;
 * 67.5, 67.6).
 *
 *   .crawl{position:absolute;left:0;top:0;offset-rotate:auto 90deg;transition:offset-distance 1s linear;
 *          filter:drop-shadow(1.5px 2.5px 1.5px rgba(0,0,0,.6))}
 *   .crawl.rev{offset-rotate:auto -90deg}
 *
 * The distance along the path is one shared value moving linearly; the UI thread turns it into the
 * spider's place and heading on the rounded path (`pointOnPath`), so the spider's box is centred on
 * the path and faces its way, as `offset-path` does.
 */
import { memo, useCallback, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { crawlerTurn, pointOnPath, SPIDER_REACH, SPIDER_ZOOM, withinReach, type CrawlerBrain, type CrawlerMove } from '@/engines/spiders';
import { spider } from '@/engines/spookyArt';
import { SPIDER_SHADOWS } from '@/theme/spookyFilters';

import { SpiderSvg } from './SpiderSvg';
import { useSpiderActor, type RegisterActor } from './useSpiderActor';
import type { SpiderGait } from './useSpiderGait';

export interface CrawlerProps {
  readonly brain: CrawlerBrain;
  readonly index: number;
  readonly register: RegisterActor;
  readonly live: boolean;
}

export const Crawler = memo(function Crawler({ brain, index, register, live }: CrawlerProps) {
  const { kind, path } = brain.spec;
  const zoom = SPIDER_ZOOM.crawler;
  const art = useMemo(() => spider(kind, zoom), [kind, zoom]);
  const half = art.size / 2;
  const dist = useSharedValue(brain.state.dist);
  const reversed = useSharedValue(brain.state.dir < 0 ? 1 : 0);

  const senses = useCallback(
    (tx: number, ty: number) => {
      const at = pointOnPath(path, dist.get());
      return withinReach(tx, ty, at.x, at.y, SPIDER_REACH.crawler);
    },
    [path, dist],
  );

  const apply = useCallback(
    (move: CrawlerMove, gait: SpiderGait) => {
      reversed.set(move.reversed ? 1 : 0);
      dist.set(withTiming(move.to, { duration: move.seconds * 1000, easing: Easing.linear }));
      gait.stride(move.seconds, move.fast);
    },
    [dist, reversed],
  );

  const gait = useSpiderActor({ index, register, live, brain, senses, apply });

  const onPath = useAnimatedStyle(() => {
    const at = pointOnPath(path, dist.value);
    return {
      transform: [
        { translateX: at.x - half },
        { translateY: at.y - half },
        { rotate: `${crawlerTurn(at.angle, reversed.value > 0)}deg` },
      ],
    };
  });

  return (
    <Animated.View testID="spooky-crawler" pointerEvents="none" style={[styles.crawl, { width: art.size, height: art.size }, onPath]}>
      <SpiderSvg art={art} zoom={zoom} shadow={SPIDER_SHADOWS.crawl} walk={gait.walk} gait={gait.gait} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // .crawl { position: absolute; left: 0; top: 0 }
  crawl: { position: 'absolute', left: 0, top: 0 },
});
