/**
 * A screen's arrival: what lets a tap feel answered at once.
 *
 * Building a screen's contents takes a while (most of all after dark, with its liquid and spooky
 * layers), and until a new screen's first frame is on view the native transition cannot start, so a
 * tap seemed to do nothing. A screen therefore commits its frame first (the paper, the background
 * layers, the Tab_Bar) and its contents just after, in a transition: the screen slides in at once,
 * React builds the contents in slices that leave taps free, and they fade in when ready. The
 * spooky decorations come last, once the contents are in, and fade in too.
 *
 * Under the Motion_Policy nothing fades; the stages still come one after the other. The Test_Suite
 * turns the staging off (`setStagedArrival`), so a frame draws everything in its first render there.
 */
import { startTransition, useEffect, useState } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { stagedArrival } from './arrivalStaging';

/** The contents' and the decorations' fade in. */
const FADE_MS = 180;

export type ArrivalStage = 'frame' | 'contents' | 'settled';

export function useArrival(calm: boolean) {
  const [stage, setStage] = useState<ArrivalStage>(() => (stagedArrival() ? 'frame' : 'settled'));
  const [instant] = useState(() => calm || !stagedArrival());
  const shown = useSharedValue(instant ? 1 : 0);
  const decor = useSharedValue(instant ? 1 : 0);

  useEffect(() => {
    if (stage === 'frame') {
      startTransition(() => setStage('contents'));
      return;
    }
    if (stage === 'contents') {
      shown.set(calm ? 1 : withTiming(1, { duration: FADE_MS }));
      // the decorations once the contents are drawn
      const frame = requestAnimationFrame(() => startTransition(() => setStage('settled')));
      return () => cancelAnimationFrame(frame);
    }
    decor.set(calm ? 1 : withTiming(1, { duration: FADE_MS }));
  }, [stage, calm, shown, decor]);

  const contentsStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const decorStyle = useAnimatedStyle(() => ({ opacity: decor.get() }));
  return { contents: stage !== 'frame', settled: stage === 'settled', contentsStyle, decorStyle };
}
