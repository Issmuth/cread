/**
 * The Reader_Screen's page gestures and page-turn motion (37.2, 42.5):
 * - a horizontal swipe turns to the next (leftward) or previous (rightward) Screen_Page, and the new
 *   page slides in from the side it came from by transform only (no motion under the Motion_Policy);
 * - while Line focus is on, a vertical drag that starts on the band moves the band to the line under
 *   the finger.
 */
import { useCallback, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import {
    usePanGesture,
    type GestureTouchEvent
} from 'react-native-gesture-handler';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** A swipe of this far or this fast turns the page. */
const SWIPE_DISTANCE = 40;
const SWIPE_VELOCITY = 500;
/** The pan only starts after this much horizontal movement, and fails on this much vertical. */
const SWIPE_SLOP = 24;
const DRAG_SLOP = 6;
/** The slide uses the sheets' motion: 320 ms, cubic-bezier(.2,.9,.3,1). */
const TURN_MS = 320;
const TURN_EASE = Easing.bezier(0.2, 0.9, 0.3, 1);

export interface BandDrag {
  readonly enabled: boolean;
  /** Whether a touch at `y` (in the page's box) lands on the band. */
  readonly onBand: (y: number) => boolean;
  readonly moveTo: (y: number) => void;
}

/** The slide of a newly shown page: `onTurned(direction)` starts it, `turnStyle` draws it. */
export function usePageTurnMotion() {
  const calm = useMotionPolicy();
  const { width } = useWindowDimensions();
  const slide = useSharedValue(0);
  const onTurned = useCallback(
    (direction: 1 | -1) => {
      if (calm) return;
      slide.set(direction * width);
      slide.set(withTiming(0, { duration: TURN_MS, easing: TURN_EASE }));
    },
    [calm, slide, width],
  );
  const turnStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slide.get() }] }));
  return { onTurned, turnStyle };
}

/**
 * One pan for both: a touch that starts on the band (while Line focus is on) drags the band, any
 * other touch is a swipe. Without the band a vertical move fails the pan, so the page keeps its taps.
 */
export function usePageGestures(forward: () => void, backward: () => void, band: BandDrag) {
  const { enabled, onBand, moveTo } = band;
  const dragging = useRef(false);
  const vertical: [number, number] = [-DRAG_SLOP, DRAG_SLOP];
  const across: [number, number] = [-SWIPE_SLOP, SWIPE_SLOP];
  return usePanGesture({
    disableReanimated: true,
    runOnJS: true,
    activeOffsetX: across,
    activeOffsetY: enabled ? vertical : undefined,
    failOffsetY: enabled ? undefined : across,
    onTouchesDown: (e: GestureTouchEvent) => {
      const touch = e.allTouches[0];
      dragging.current = touch !== undefined && onBand(touch.y);
    },
    onUpdate: (e) => {
      if (dragging.current) moveTo(e.y);
    },
    onDeactivate: (e) => {
      if (dragging.current) return;
      if (e.translationX < -SWIPE_DISTANCE || e.velocityX < -SWIPE_VELOCITY) forward();
      else if (e.translationX > SWIPE_DISTANCE || e.velocityX > SWIPE_VELOCITY) backward();
    },
  });
}
