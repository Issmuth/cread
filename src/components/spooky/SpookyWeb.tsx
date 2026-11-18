/**
 * One cobweb on the webs layer: a corner web (`.web`, `.web.l`) or the drape (`.drape`) of
 * design/spooky.css, drawn once as Skia pictures (66.10) inside a view that sways and trembles by
 * transform on the UI thread (66.5, 66.7).
 *
 *   .web{right:0;transform-origin:100% 0}  .web.l{right:auto;left:0;transform-origin:0 0}  .drape{left:0;transform-origin:50% 0}
 *
 * While `live`, the web sways (`websway` / `drapesway`, `--d` seconds each way, ease-in-out, alternate)
 * and its odd dew drops glint in 5 steps; otherwise it hangs still with every drop at 0.5. Each new
 * `trembles` count plays the 0.5 s tremble in place of the sway, after which the sway starts again
 * from its first keyframe, as it would when the `.tremble` class is taken off.
 */
import { Canvas, Group, Picture } from '@shopify/react-native-skia';
import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { cubicBezier } from '@/components/cards/flick';
import {
  DEW_OPACITY,
  drapeSway,
  GLINT_MS,
  glintOpacity,
  SWAY_EASING,
  TREMBLE_MS,
  WEB_AT_REST,
  webSway,
  webTremble,
} from '@/engines/spookyMotion';

import { useLoop } from './useLoop';
import type { WebPictures } from './webPictures';

export type WebPlace = 'right' | 'left' | 'top';

export interface SpookyWebProps {
  readonly art: WebPictures;
  /** `right` / `left`: a corner web; `top`: the drape. */
  readonly place: WebPlace;
  /** The `S × S` (web) or `W × 110` (drape) box the drawing belongs to. */
  readonly boxWidth: number;
  /** `--d`: seconds for one sway from `from` to `to`. */
  readonly swaySeconds: number;
  readonly live: boolean;
  /** Raised by one for every tremble to play. */
  readonly trembles: number;
  readonly testID?: string;
}

/** `ease-in-out`, as a worklet for the shared loop. */
function swayEasing(t: number): number {
  'worklet';
  return cubicBezier(...SWAY_EASING, t);
}

export const SpookyWeb = memo(function SpookyWeb({ art, place, boxWidth, swaySeconds, live, trembles, testID }: SpookyWebProps) {
  const sway = useLoop({ active: live, duration: swaySeconds * 1000, reverse: true, easing: swayEasing });
  const glint = useLoop({ active: live, duration: GLINT_MS, reverse: true });
  const tremble = useSharedValue(0);
  const trembling = useSharedValue(false);
  const drape = place === 'top';

  useEffect(() => {
    trembling.value = false;
    if (!live) cancelAnimation(tremble);
    return () => cancelAnimation(tremble);
  }, [live, tremble, trembling]);

  // the tremble plays over the sway, which goes on underneath
  useEffect(() => {
    if (!live || trembles === 0 || drape) return;
    trembling.value = true;
    tremble.value = 0;
    tremble.value = withTiming(1, { duration: TREMBLE_MS, easing: Easing.linear }, (finished) => {
      if (finished) trembling.value = false;
    });
  }, [trembles, live, drape, tremble, trembling]);

  const pose = useAnimatedStyle(() => {
    const p = !live ? WEB_AT_REST : trembling.value ? webTremble(tremble.value) : drape ? drapeSway(sway.value) : webSway(sway.value);
    const skew = { skewX: `${p.skewX}deg` };
    const turn = { rotate: `${p.rotate}deg` };
    return { transform: p.rotateFirst ? [turn, skew] : [skew, turn] };
  });

  const dew = useDerivedValue(() => (live ? glintOpacity(glint.value) : DEW_OPACITY));

  const { bounds } = art;
  // The transform origin of the box (100% 0, 0 0 or 50% 0), in the coordinates of the drawn extent.
  const originX = (place === 'right' ? boxWidth : place === 'left' ? 0 : boxWidth / 2) - bounds.x;
  const frame =
    place === 'right'
      ? { right: boxWidth - bounds.x - bounds.width, top: bounds.y }
      : { left: bounds.x, top: bounds.y };

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.web,
        frame,
        { width: bounds.width, height: bounds.height, transformOrigin: [originX, -bounds.y, 0] },
        pose,
      ]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={art.silk} />
        {art.glint !== null ? (
          <Group opacity={dew}>
            <Picture picture={art.glint} />
          </Group>
        ) : null}
        {art.clots !== null ? <Picture picture={art.clots} /> : null}
      </Canvas>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // .web, .drape { position: absolute; top: 0 }
  web: { position: 'absolute' },
});
