/**
 * A spider sitting in the screen's main cobweb (`.sit`, `addSitter()` in design/spooky.js; 67.7, 67.8).
 *
 *   .sit{position:absolute;transform:translate(50%,-50%) rotate(var(--r,35deg));filter:drop-shadow(1px 2px 1.5px rgba(0,0,0,.6));
 *        transition:top var(--t,.3s) ease-in,right var(--t,.3s) ease-in,left var(--t,.3s) ease-in}
 *   .sit.l{transform:translate(-50%,-50%) rotate(var(--r,-35deg))}
 *
 * Its seat is `web.S - web.hx` in from the web's side and `web.hy` down; from a touch it bolts to
 * 5 pt from the corner in 0.28 s and comes back over 1.8 s. Each move shakes the web (`place()`).
 * The side offset and the top are shared values, drawn as a translation of the centred spider.
 */
import { memo, useCallback, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SIT_EASING, SPIDER_REACH, SPIDER_ZOOM, sitterCentre, withinReach, type SitterBrain, type SitterPlace } from '@/engines/spiders';
import { spider } from '@/engines/spookyArt';
import { SPIDER_SHADOWS } from '@/theme/spookyFilters';

import { SpiderSvg } from './SpiderSvg';
import { useSpiderActor, type RegisterActor } from './useSpiderActor';
import type { SpiderGait } from './useSpiderGait';

const sitEasing = Easing.bezier(...SIT_EASING);

export interface SitterProps {
  readonly brain: SitterBrain;
  readonly index: number;
  readonly register: RegisterActor;
  readonly live: boolean;
  /** The screen's width, for a sitter in a right-hand web. */
  readonly width: number;
  /** Shakes the web the sitter sits in. */
  readonly trembleWeb: () => void;
}

export const Sitter = memo(function Sitter({ brain, index, register, live, width, trembleWeb }: SitterProps) {
  const { kind, left, rotate, home } = brain.spec;
  const zoom = SPIDER_ZOOM.sitter;
  const art = useMemo(() => spider(kind, zoom), [kind, zoom]);
  const half = art.size / 2;
  const x = useSharedValue(home.x);
  const y = useSharedValue(home.y);

  const senses = useCallback(
    (tx: number, ty: number) => {
      const [cx, cy] = sitterCentre(left, x.get(), y.get(), width);
      return withinReach(tx, ty, cx, cy, SPIDER_REACH.sitter);
    },
    [left, width, x, y],
  );

  const apply = useCallback(
    (place: SitterPlace, gait: SpiderGait) => {
      const timing = { duration: place.seconds * 1000, easing: sitEasing };
      x.set(withTiming(place.x, timing));
      y.set(withTiming(place.y, timing));
      gait.stride(place.seconds, place.seconds < 0.5);
      trembleWeb();
    },
    [x, y, trembleWeb],
  );

  const gait = useSpiderActor({ index, register, live, brain, senses, apply });

  const seat = useAnimatedStyle(() => {
    const [cx, cy] = sitterCentre(left, x.value, y.value, width);
    return { transform: [{ translateX: cx - half }, { translateY: cy - half }, { rotate: `${rotate}deg` }] };
  });

  return (
    <Animated.View testID="spooky-sitter" pointerEvents="none" style={[styles.sit, { width: art.size, height: art.size }, seat]}>
      <SpiderSvg art={art} zoom={zoom} shadow={SPIDER_SHADOWS.sit} walk={gait.walk} gait={gait.gait} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  sit: { position: 'absolute', left: 0, top: 0 },
});
