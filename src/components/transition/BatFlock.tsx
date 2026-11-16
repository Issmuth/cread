/**
 * The bats of one `bats(n)` call (4.10). `spooky.js` appends them to the page together, so their
 * `batbob` and `flap` animations start at the same moment and stay in step; one pair of shared
 * values drives them all. `infinite alternate` is a repeat that reverses; since the curve is
 * `ease-in-out`, which is symmetric, easing the reversed leg equals CSS's eased reverse.
 */
import { memo, useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { BAT_BOB_MS, EASE_IN_OUT, WING_FLAP_MS } from '@/engines/nightfall';
import type { BatState } from '@/theme/themeTransition';

import { FlyingBat } from './FlyingBat';

const EASE_IN_OUT_CURVE = Easing.bezier(...EASE_IN_OUT);

export interface BatFlockProps {
  readonly bats: readonly BatState[];
}

export const BatFlock = memo(function BatFlock({ bats }: BatFlockProps) {
  const flap = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    flap.value = withRepeat(withTiming(1, { duration: WING_FLAP_MS, easing: EASE_IN_OUT_CURVE }), -1, true);
    bob.value = withRepeat(withTiming(1, { duration: BAT_BOB_MS, easing: EASE_IN_OUT_CURVE }), -1, true);
    return () => {
      cancelAnimation(flap);
      cancelAnimation(bob);
    };
  }, [flap, bob]);

  return (
    <>
      {bats.map((bat) => (
        <FlyingBat key={bat.id} testID="nightfall-bat" flight={bat.flight} flap={flap} bob={bob} />
      ))}
    </>
  );
});
