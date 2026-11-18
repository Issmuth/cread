/**
 * `StatusFade`: the `.status` band fixed at the top of the frame (19.2).
 *
 * As tall as the larger of 48 pt and the top Safe_Area_Inset, in the screen's background colour with
 * no texture (the content's scroll area starts below the status bar, so the band's lower part fades
 * the content where it scrolls out of sight): by day `linear-gradient(var(--paper) 55%, transparent)`, in the Spooky_Theme
 * `linear-gradient(rgba(paper,.82) 18%, transparent)`, and the `coal` versions on the `.phone.dark`
 * screens (app.css `.status`, `.phone.dark .status`; spooky.css). It sits above the content
 * (`z-index: 6`) and lets touches through (`pointer-events: none`). The Prototype's fake clock and
 * battery are left out: the operating system draws the real status bar over the band.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';

import { statusFadeHeight } from './frameLayout';

/** `.status { z-index: 6 }`. */
export const STATUS_FADE_Z = 6;

export interface StatusFadeProps {
  /** The `.phone.dark` screens fade from `coal` instead of `paper`. */
  readonly dark?: boolean;
}

export const StatusFade = memo(function StatusFade({ dark = false }: StatusFadeProps) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const height = statusFadeHeight(tokens.size, insets.top);
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="status-fade"
      pointerEvents="none"
      style={[styles.fade, { height }, backgroundStyle(tokens.gradient[dark ? 'phoneDarkStatus' : 'status'])]}
    />
  );
});

const styles = StyleSheet.create({
  // position: absolute; inset: 0 0 auto 0
  fade: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: STATUS_FADE_Z },
});
