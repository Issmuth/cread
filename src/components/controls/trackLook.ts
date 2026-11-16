/**
 * Token values of the toggle tracks: `.tog i` (app.css:400-403) and `.switch i` (209-213), with the
 * Spooky_Theme overrides of spooky.css:139-141 (`.spooky :is(.tog,.switch,.spook) i`).
 *
 * The Day_Theme `.switch i` and its thumb have no `box-shadow` in app.css; the generated Day table
 * carries the spooky.css values under those keys (the `:is()` rule names no Day_Theme selector), so
 * the switch shadows are read only under the Spooky_Theme.
 */
import type { BoxShadowValue } from 'react-native';

import type { Tokens } from '@/theme/tokens';
import type { GradientToken, ThemeName } from '@/theme/types';

export type TrackKind = 'tog' | 'switch';

interface TrackState {
  readonly track: { readonly backgroundColor: string; readonly boxShadow: readonly BoxShadowValue[] };
  readonly thumb: { readonly boxShadow: readonly BoxShadowValue[] };
  readonly thumbFill: GradientToken;
}

export interface TrackLook {
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly thumb: number;
  readonly inset: number;
  readonly travel: number;
  readonly off: TrackState;
  readonly on: TrackState;
}

const NONE: readonly BoxShadowValue[] = [];

export function trackLook(tokens: Tokens, theme: ThemeName, kind: TrackKind): TrackLook {
  const { size: s, colour: c, shadow: sh, gradient: g } = tokens;
  if (kind === 'tog') {
    return {
      width: s.togIWidth,
      height: s.togIHeight,
      radius: s.togIBorderRadius,
      thumb: s.togIAfterWidth,
      inset: s.togIAfterTop,
      travel: s.togCheckedIAfterTranslateX,
      off: {
        track: { backgroundColor: c.togIBackground, boxShadow: sh.togI },
        thumb: { boxShadow: sh.togIAfter },
        thumbFill: g.togIAfter,
      },
      on: {
        track: { backgroundColor: c.togCheckedIBackground, boxShadow: sh.togCheckedI },
        thumb: { boxShadow: sh.togCheckedIAfter },
        thumbFill: g.togCheckedIAfter,
      },
    };
  }
  const spooky = theme === 'spooky';
  return {
    width: s.switchIWidth,
    height: s.switchIHeight,
    radius: s.switchIBorderRadius,
    thumb: s.switchIAfterWidth,
    inset: s.switchIAfterTop,
    travel: s.switchCheckedIAfterTranslateX,
    off: {
      track: { backgroundColor: c.switchIBackground, boxShadow: spooky ? sh.switchI : NONE },
      thumb: { boxShadow: spooky ? sh.switchIAfter : NONE },
      thumbFill: g.switchIAfter,
    },
    on: {
      track: { backgroundColor: c.switchCheckedIBackground, boxShadow: spooky ? sh.switchCheckedI : NONE },
      thumb: { boxShadow: spooky ? sh.switchCheckedIAfter : NONE },
      thumbFill: g.switchCheckedIAfter,
    },
  };
}
