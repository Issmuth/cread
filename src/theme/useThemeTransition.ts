/**
 * `useThemeTransition()`: what the Theme_Controls call (4.1, 4.4 to 4.7, 4.11).
 *
 * - `run(target)`: the Room_Screen cards (`data-spooky-set`): the active theme changes nothing, else
 *   the nightfall or dawn transition plays, or under the Motion_Policy the theme applies at once.
 * - `toggle()`: the Settings "Spooky mode" switch (`data-spooky-toggle`), the other theme.
 * - `changing`: true while a transition has not applied its theme; presses are ignored meanwhile.
 *
 * Control states follow the applied theme (`useTheme().name`), not the press (4.2).
 */
import { useCallback, useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';

import { useThemeStore } from '@/state/theme';

import { themeTransition, type ThemeChangeResult, type ThemeTransitionController } from './themeTransition';
import type { ThemeName } from './types';
import { useMotionPolicy } from './useMotionPolicy';

export interface ThemeTransitionApi {
  readonly run: (target: ThemeName) => ThemeChangeResult;
  readonly toggle: () => ThemeChangeResult;
  readonly changing: boolean;
}

export function useThemeTransition(controller: ThemeTransitionController = themeTransition): ThemeTransitionApi {
  const calm = useMotionPolicy();
  const { width, height } = useWindowDimensions();
  const changing = useSyncExternalStore(
    controller.subscribe,
    () => controller.snapshot().changing,
    () => controller.snapshot().changing,
  );
  const run = useCallback(
    (target: ThemeName) => controller.run(target, { calm, width, height }),
    [controller, calm, width, height],
  );
  const toggle = useCallback(
    () => run(useThemeStore.getState().name === 'spooky' ? 'day' : 'spooky'),
    [run],
  );
  return { run, toggle, changing };
}
