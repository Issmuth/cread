/**
 * `ThemeTransitionOverlay`: the nightfall and dawn veils and the bats (4.4, 4.5, 4.10), drawn above
 * all screen content. Mount it once, last, in the root layout, so it covers every screen and sheet.
 * It never takes touches and is hidden from screen readers, and renders nothing while idle.
 */
import { memo, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { themeTransition, type ThemeTransitionController } from '@/theme/themeTransition';

import { BatFlock } from './BatFlock';
import { NightfallVeil } from './NightfallVeil';

export interface ThemeTransitionOverlayProps {
  /** The app-wide controller by default; tests pass their own. */
  readonly controller?: ThemeTransitionController;
}

export const ThemeTransitionOverlay = memo(function ThemeTransitionOverlay({
  controller = themeTransition,
}: ThemeTransitionOverlayProps) {
  const { veils, flocks } = useSyncExternalStore(controller.subscribe, controller.snapshot, controller.snapshot);
  if (veils.length === 0 && flocks.length === 0) return null;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="theme-transition"
      pointerEvents="none"
      style={styles.overlay}
    >
      {veils.map((veil) => (
        <NightfallVeil key={veil.id} testID={`nightfall-veil-${veil.kind}`} kind={veil.kind} phase={veil.phase} />
      ))}
      {flocks.map((flock) => (
        <BatFlock key={flock.id} bats={flock.bats} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100 },
});
