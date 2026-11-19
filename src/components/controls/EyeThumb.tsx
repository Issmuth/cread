/**
 * `EyeThumb`: a toggle's or switch's thumb under the Spooky_Theme, an eye (68.2), spooky.css:
 *
 *   :is(.tog,.switch,.spook) i::after { background: linear-gradient(#56443e, #2c211e 52%, #0d0807 54%, #3d2e2a 58%, #34272300) }
 *   [aria-checked=true] i::after { background: radial-gradient(circle at calc(50% + var(--ex)) calc(50% + var(--ey)),
 *     #050303 0 16%, #a3170f 17% 30%, #5a0906 31% 37%, #f3ead7 38% 100%); animation: blink 7s infinite }
 *   i { transition: --ex .22s ease-out, --ey .22s ease-out }
 *   @keyframes blink { 0%, 93%, 100% { scale: 1 1 } 96% { scale: 1 .08 } }
 *
 * Shut, the thumb is the eyelid. Open, the pupil turns toward the last touch or glance (`eyeLook`),
 * measured from the track's centre as `lookAt()` measures the `i`. Moving the gradient's centre also
 * moves its farthest corner, so the rings are a disc translated by the offset and scaled by the
 * farthest-corner distance (71.6). The eye blinks at the end of each 7 s cycle while its screen is in
 * focus and the Motion_Policy is off; under the Motion_Policy it neither blinks nor glances.
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    measure,
    useAnimatedReaction,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    type AnimatedRef,
    type SharedValue,
} from 'react-native-reanimated';

import { RadialPaint } from '@/components/cards/RadialPaint';
import { useAppActive } from '@/components/liquid/liquidGates';
import type { GradientToken } from '@/theme/types';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { backgroundStyle } from './background';
import { eyeOffset, lookPoint, useEyeGlances } from './eyeLook';
import type { TrackLook } from './trackLook';

/** `blink 7s`: still to 93 %, shut at 96 %, open again at 100 %. */
export const BLINK_MS = 7000;
const BLINK_SHUT = 0.08;
const BLINK_STILL_MS = BLINK_MS * 0.93;
const BLINK_CLOSE_MS = BLINK_MS * 0.03;
const BLINK_OPEN_MS = BLINK_MS * 0.04;
/** CSS `ease`, the keyframes' default timing function. */
const CSS_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
/** `transition: --ex .22s ease-out`. */
const LOOK = { duration: 220, easing: Easing.bezier(0, 0, 0.58, 1) };

/** The open eye's rings, centred on a box of their own (`closest-side` of it is the farthest corner). */
function irisToken(open: GradientToken): GradientToken {
  return open.map((layer) => (layer.kind === 'radial' ? { ...layer, at: '50% 50%', extent: 'closest-side' } : layer));
}

/** The farthest-corner distance of a `size` circle's gradient centred `ex`, `ey` from its middle. */
export function eyeReach(size: number, ex: number, ey: number): number {
  'worklet';
  return Math.hypot(size / 2 + Math.abs(ex), size / 2 + Math.abs(ey));
}

export interface EyeThumbProps {
  readonly look: TrackLook;
  readonly checked: boolean;
  /** 0 shut, 1 open: the track's own checked fade. */
  readonly fade: SharedValue<number>;
  /** The track (`i`), whose centre the eye looks from. */
  readonly trackRef: AnimatedRef<View>;
}

export const EyeThumb = memo(function EyeThumb({ look, checked, fade, trackRef }: EyeThumbProps) {
  const calm = useMotionPolicy();
  const focused = useScreenFocused();
  const appActive = useAppActive();
  const awake = checked && focused && appActive && !calm;
  useEyeGlances(awake);

  const size = look.thumb;
  const reach0 = eyeReach(size, 0, 0);
  const iris = useMemo(() => irisToken(look.on.thumbFill), [look.on.thumbFill]);
  const box = reach0 * 2;
  const d = `M0 ${reach0}A${reach0} ${reach0} 0 1 1 ${box} ${reach0}A${reach0} ${reach0} 0 1 1 0 ${reach0}Z`;

  const open = useSharedValue(checked);
  const ex = useSharedValue(0);
  const ey = useSharedValue(0);
  const blink = useSharedValue(1);

  useEffect(() => {
    open.set(checked);
  }, [open, checked]);

  useEffect(() => {
    cancelAnimation(blink);
    blink.set(1);
    if (!awake) return;
    blink.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: BLINK_STILL_MS }),
          withTiming(BLINK_SHUT, { duration: BLINK_CLOSE_MS, easing: CSS_EASE }),
          withTiming(1, { duration: BLINK_OPEN_MS, easing: CSS_EASE }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(blink);
  }, [awake, blink]);

  // only open eyes on the screen in view look (one behind it in the stack cannot be measured);
  // each measures its track, then turns
  const point = lookPoint();
  const looking = useSharedValue(awake);
  useEffect(() => {
    looking.set(awake);
  }, [looking, awake]);
  useAnimatedReaction(
    () => point.get(),
    (p, previous) => {
      if (previous === null || p.n === previous.n || !looking.get()) return;
      const m = measure(trackRef);
      if (m === null) return;
      const [x, y] = eyeOffset(p.x - (m.pageX + m.width / 2), p.y - (m.pageY + m.height / 2));
      ex.set(withTiming(x, LOOK));
      ey.set(withTiming(y, LOOK));
    },
  );

  const shut = useAnimatedStyle(() => ({ opacity: 1 - fade.get() }));
  const opened = useAnimatedStyle(() => ({ opacity: fade.get(), transform: [{ scaleY: blink.get() }] }));
  const turn = useAnimatedStyle(() => {
    const x = ex.get();
    const y = ey.get();
    return { transform: [{ translateX: x }, { translateY: y }, { scale: eyeReach(size, x, y) / reach0 }] };
  });
  const round = { borderRadius: size / 2 };

  return (
    <>
      <Animated.View
        testID="eye-lid"
        style={[StyleSheet.absoluteFill, round, backgroundStyle(look.off.thumbFill), look.off.thumb, shut]}
      />
      <Animated.View testID="eye-open" style={[StyleSheet.absoluteFill, opened]}>
        <View style={[StyleSheet.absoluteFill, round, styles.clip]}>
          <Animated.View
            style={[styles.iris, { left: size / 2 - reach0, top: size / 2 - reach0, width: box, height: box }, turn]}
          >
            <RadialPaint width={box} height={box} d={d} layers={iris} testID="eye-iris" />
          </Animated.View>
        </View>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, round, look.on.thumb]} />
      </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  iris: { position: 'absolute' },
});
