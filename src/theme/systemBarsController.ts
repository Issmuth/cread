/**
 * The one app-wide BarRegistry and the native side that applies its state (2.6, 2.10).
 *
 * Changes are applied synchronously when the registry changes, well inside the 100 ms of 2.6.
 * Style names: `'dark'` means dark content for both bars. (expo-navigation-bar's native
 * `setStyle("dark")` sets `isAppearanceLightNavigationBars`, i.e. dark buttons over a light
 * background, like expo-status-bar's `'dark'`.) The navigation bar style only takes effect with
 * the plugin's `enforceContrast: false` (app.json), which also keeps the bar free of a scrim (2.7).
 */
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import { dayTokens } from './tokens';
import { createBarRegistry, type BarState } from './systemBars';

const paper = dayTokens.colour.paper;

export const systemBars = createBarRegistry({ top: paper, bottom: paper });

let applied: BarState | null = null;

function apply(state: BarState): void {
  if (applied === null || applied.status !== state.status) StatusBar.setStyle(state.status, true);
  if (applied === null || applied.statusHidden !== state.statusHidden) StatusBar.setHidden(state.statusHidden, 'fade');
  if (Platform.OS === 'android' && (applied === null || applied.navigation !== state.navigation)) {
    NavigationBar.setStyle(state.navigation);
  }
  applied = state;
}

systemBars.subscribe(apply);

/** Applies the current state once at start-up, before any screen publishes. */
export function startSystemBars(): void {
  if (applied === null) apply(systemBars.current());
}
