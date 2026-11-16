/**
 * A spider hanging on its thread (`.dangle`, `addDangler()` in design/spooky.js; 67.3, 67.4).
 *
 *   .dangle{position:absolute;top:0;width:0;height:0;transform-origin:50% 0}
 *   .spooky .live .dangle{animation:pendulum 4.6s ease-in-out infinite alternate}
 *   .dangle .thread{position:absolute;left:0;top:0;width:1px;height:var(--drop,40px);background:linear-gradient(...);
 *                   transition:height var(--t,3s) cubic-bezier(.45,0,.3,1)}
 *   .dangle .spdr{position:absolute;left:0;top:var(--drop,40px);transform:translate(-50%,-28%) rotate(180deg);
 *                 filter:drop-shadow(0 0 1.2px rgba(236,228,210,.5));transition:top var(--t,3s) cubic-bezier(.45,0,.3,1)}
 *
 * The drop is one shared value: the thread, drawn at the longest drop, is scaled down to it from its
 * top and the spider is moved to its end, both as transforms (71.6).
 */
import { memo, useCallback, useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import {
    DANGLE_EASING,
    DANGLE_SPIDER_LIFT,
    danglerCentre,
    PENDULUM_MS,
    pendulumSwing,
    SPIDER_REACH,
    SPIDER_ZOOM,
    withinReach,
    type DanglerBrain,
    type SpiderMove,
} from '@/engines/spiders';
import { spider } from '@/engines/spookyArt';
import { SWAY_EASING } from '@/engines/spookyMotion';
import { SPIDER_SHADOWS } from '@/theme/spookyFilters';
import { useTokens } from '@/theme/ThemeProvider';

import { SpiderSvg } from './SpiderSvg';
import { useSpiderActor, type RegisterActor } from './useSpiderActor';
import type { SpiderGait } from './useSpiderGait';

const dangleEasing = Easing.bezier(...DANGLE_EASING);
const pendulumEasing = Easing.bezier(...SWAY_EASING);

export interface DanglerProps {
  readonly brain: DanglerBrain;
  readonly index: number;
  readonly register: RegisterActor;
  readonly live: boolean;
}

export const Dangler = memo(function Dangler({ brain, index, register, live }: DanglerProps) {
  const tokens = useTokens();
  const { kind, x, max } = brain.spec;
  const zoom = SPIDER_ZOOM.dangler;
  const art = useMemo(() => spider(kind, zoom), [kind, zoom]);
  const size = art.size;
  const drop = useSharedValue(brain.state.drop);
  const swing = useSharedValue(0);

  useEffect(() => {
    swing.value = 0;
    if (!live) {
      cancelAnimation(swing);
      return;
    }
    swing.value = withRepeat(withTiming(1, { duration: PENDULUM_MS, easing: pendulumEasing }), -1, true);
    return () => cancelAnimation(swing);
  }, [live, swing]);

  const senses = useCallback(
    (tx: number, ty: number) => {
      const [cx, cy] = danglerCentre(x, drop.get(), size, pendulumSwing(live, swing.get()));
      return withinReach(tx, ty, cx, cy, SPIDER_REACH.dangler);
    },
    [x, size, live, drop, swing],
  );

  const apply = useCallback(
    (move: SpiderMove, gait: SpiderGait) => {
      drop.set(withTiming(move.to, { duration: move.seconds * 1000, easing: dangleEasing }));
      gait.stride(move.seconds, move.fast);
    },
    [drop],
  );

  const gait = useSpiderActor({ index, register, live, brain, senses, apply });

  const hanging = useAnimatedStyle(() => ({ transform: [{ rotate: `${pendulumSwing(live, swing.value)}deg` }] }));
  const thread = useAnimatedStyle(() => ({ transform: [{ scaleY: drop.value / max }] }));
  const turn = `${tokens.size.dangleSpdrRotate}deg`;
  const body = useAnimatedStyle(() => ({
    transform: [{ translateX: -size / 2 }, { translateY: drop.value - DANGLE_SPIDER_LIFT * size }, { rotate: turn }],
  }));

  return (
    <Animated.View testID="spooky-dangler" pointerEvents="none" style={[styles.dangle, { left: x }, hanging]}>
      <Animated.View
        style={[
          styles.thread,
          backgroundStyle(tokens.gradient.dangleThread),
          { width: tokens.size.dangleThreadWidth, height: max },
          thread,
        ]}
      />
      <Animated.View style={[styles.spider, { width: size, height: size }, body]}>
        <SpiderSvg art={art} zoom={zoom} shadow={SPIDER_SHADOWS.dangle} walk={gait.walk} gait={gait.gait} />
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // .dangle { position: absolute; top: 0; width: 0; height: 0; transform-origin: 50% 0 }
  dangle: { position: 'absolute', top: 0, width: 0, height: 0, transformOrigin: 'top', overflow: 'visible' },
  // .dangle .thread { position: absolute; left: 0; top: 0 }, scaled from its top
  thread: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top' },
  spider: { position: 'absolute', left: 0, top: 0 },
});
