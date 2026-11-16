/**
 * `applyTheme(name)`: applies a theme change (4.3, 4.8). The theme store saves the new theme, and
 * the Paper reading aid becomes Night for the Spooky_Theme or Aged for the Day_Theme, replacing
 * whichever Paper was chosen (Sharp included), as a choice on the Aids_Screen would (42.4).
 *
 * Both writes are synchronous, so React renders them in one commit (3.7). Applying the theme that
 * is already active changes nothing. Transitions (4.4 to 4.7) are the caller's job: they call this
 * at the moment the theme is applied.
 */
import { useAidsStore, type AidPaper } from '@/state/aids';
import { useThemeStore } from '@/state/theme';

import type { ThemeName } from './types';

export const PAPER_FOR_THEME: Readonly<Record<ThemeName, AidPaper>> = {
  day: 'parchment',
  spooky: 'night',
};

/** Returns false when `name` is already the active theme. */
export function applyTheme(name: ThemeName): boolean {
  if (useThemeStore.getState().name === name) return false;
  useThemeStore.getState().update({ name });
  useAidsStore.getState().update({ paper: PAPER_FOR_THEME[name] });
  return true;
}
