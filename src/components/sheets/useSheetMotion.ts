/**
 * `useSheetMotion(open, calm)`: the Bottom_Sheet slide (18.2, 18.7).
 *
 * `progress` runs to 1 on open and to 0 on close over 320 ms with the Prototype's
 * cubic-bezier(.2,.9,.3,1); the sheet moves by transform only, its opacity stays 1. `visible` turns
 * true at once on open and stays true until the closing slide ends, as `visibility 0s .32s` does;
 * then the sheet is no longer drawn or exposed to screen readers. Under the Motion_Policy both
 * happen in the first frame after the change, with no slide.
 */
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SHEET_BEZIER, SHEET_MS, sheetShift } from './sheetLayout';

export const SHEET_EASE = Easing.bezier(...SHEET_BEZIER);

export function useSheetMotion(open: boolean, calm: boolean) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [closing, setClosing] = useState(false);
  if (prevOpen !== open) {
    setPrevOpen(open);
    setClosing(!open && !calm);
  }

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setClosing(false), SHEET_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  const progress = useSharedValue(open ? 1 : 0);
  const height = useSharedValue(0);

  useLayoutEffect(() => {
    const target = open ? 1 : 0;
    progress.set(calm ? target : withTiming(target, { duration: SHEET_MS, easing: SHEET_EASE }));
  }, [open, calm, progress]);

  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetShift(progress.value, height.value) }],
  }));

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      height.set(event.nativeEvent.layout.height);
    },
    [height],
  );

  return { visible: open || closing, slide, onLayout };
}
