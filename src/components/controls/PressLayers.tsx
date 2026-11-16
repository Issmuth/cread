/**
 * Layers the pressable controls share.
 *
 * - `Dimmed` applies a CSS `filter` to a control and its drop shadow. React Native clips a filtered
 *   view to its bounds, so the filter sits on a wrapper widened by `FILTER_ROOM` on each side (and
 *   pulled back by the same negative margin), which leaves the layout unchanged.
 * - `CrossFade` draws a resting and an active layer and fades between them by opacity, so press
 *   feedback that the Prototype gives as a shadow or fill change animates only opacity (71.6).
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type BoxShadowValue, type FilterFunction } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** Covers the largest drop shadow of a button: 7 pt offset + 12 pt blur (`.btn-cream`). */
export const FILTER_ROOM = 20;

export function Dimmed({
  filter,
  children,
}: {
  readonly filter: readonly FilterFunction[] | undefined;
  readonly children: ReactNode;
}) {
  return (
    <View pointerEvents="box-none" style={[styles.room, filter !== undefined && { filter }]}>
      {children}
    </View>
  );
}

interface LayerLook {
  readonly backgroundColor?: string;
  readonly boxShadow?: readonly BoxShadowValue[];
}

export interface CrossFadeProps {
  readonly rest: LayerLook;
  readonly active: LayerLook;
  /** 0 shows `rest`, 1 shows `active`. */
  readonly progress: SharedValue<number>;
  /** A second value whose maximum with `progress` is used (a button sunk after its Done action). */
  readonly hold?: SharedValue<number>;
  readonly borderRadius: number;
}

export const CrossFade = memo(function CrossFade({ rest, active, progress, hold, borderRadius }: CrossFadeProps) {
  const activeOpacity = useAnimatedStyle(() => ({
    opacity: Math.max(progress.value, hold === undefined ? 0 : hold.value),
  }));
  const restOpacity = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(progress.value, hold === undefined ? 0 : hold.value),
  }));
  const shape = { borderRadius };
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, rest, restOpacity]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, active, activeOpacity]} />
    </>
  );
});

const styles = StyleSheet.create({
  room: { margin: -FILTER_ROOM, padding: FILTER_ROOM },
});
