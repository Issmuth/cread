/**
 * The Seals_Screen panel's bar in the day theme (device review, 30 Nov: the coal track with a cream
 * fill "is not appealing and not in line with the app's theme"): a groove pressed into the parchment,
 * filled with the selected seal's own wax, rounded off at its end by a drop of the same wax, as if the
 * seal were being poured toward its target. After dark the panel keeps the glass tube of blood.
 *
 * The groove's inset shadow is drawn on a hardware layer (`ShadowView`, Android rules); the fill runs
 * to its length on a new seal in a short ease.
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { WAX_COLOURS } from '@/components/cards';
import { ShadowView } from '@/components/controls/InsetShadow';
import type { SealTone } from '@/domain';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

const HEIGHT = 10;
const DROP = 15;
const RUN_MS = 520;

export const WaxBar = memo(function WaxBar({
  pct,
  tone,
  testID,
}: {
  readonly pct: number;
  readonly tone: SealTone;
  readonly testID?: string;
}) {
  const calm = useMotionPolicy();
  const wax = WAX_COLOURS[tone];
  const fill = Math.min(100, Math.max(0, pct));
  const run = useSharedValue(calm ? fill : 0);
  useEffect(() => {
    run.set(
      calm
        ? fill
        : withTiming(fill, {
            duration: RUN_MS,
            easing: Easing.out(Easing.cubic),
          }),
    );
  }, [fill, calm, run]);
  const width = useAnimatedStyle(() => ({ width: `${run.get()}%` }));
  const gloss = `linear-gradient(180deg, ${wax.light} 0%, ${wax.light} 35%, ${wax.dark} 100%)`;
  return (
    <View style={styles.wrap} testID={testID}>
      <ShadowView
        style={[
          styles.groove,
          {
            backgroundColor: 'rgba(74,52,28,0.13)',
            boxShadow: 'inset 0 1.5px 2.5px rgba(43,32,20,0.42), inset 0 -1px 0 rgba(255,248,232,0.5)',
          },
        ]}
      />
      {fill > 0 ? (
        <Animated.View style={[styles.fillRow, width]}>
          <View style={[styles.fill, { backgroundImage: gloss }]}>
            <View style={styles.shine} />
          </View>
          <View
            style={[
              styles.drop,
              {
                backgroundImage: `radial-gradient(circle at 36% 30%, ${wax.light} 0%, ${wax.light} 25%, ${wax.dark} 100%)`,
                boxShadow: '0 1.5px 2px rgba(43,32,20,0.45)',
              },
            ]}
          />
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { height: DROP, justifyContent: 'center' },
  groove: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
  },
  fillRow: {
    height: DROP,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: DROP,
  },
  fill: {
    flex: 1,
    height: HEIGHT - 2,
    marginLeft: 1,
    marginRight: -DROP / 2,
    borderRadius: HEIGHT / 2,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: 1.5,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(255,250,235,0.45)',
  },
  drop: { width: DROP, height: DROP, borderRadius: DROP / 2 },
});
