/**
 * Button sizes with "Larger buttons" applied (73.1), from `.big .btn`, `.big .btn-sm` and
 * `.big .icon-btn` in app.css:650-652.
 *
 * Text follows the cascade: `.big .btn` (16 pt) comes after `.twin2 .btn` (13 pt) and wins over it in
 * the Day_Theme; `.spooky .btn` and `.spooky .twin2 .btn` come later and win over `.big .btn`, which
 * the `bigBtn` token already reflects for the Spooky_Theme (15.5 pt).
 */
import { useMemo } from 'react';

import { useAccessStore } from '@/state/access';
import { useTheme } from '@/theme/ThemeProvider';
import type { TextStyleKey, Tokens } from '@/theme/tokens';
import type { ThemeName } from '@/theme/types';

export interface ControlSizes {
  readonly btnMinHeight: number;
  readonly btnSmMinHeight: number;
  readonly btnSmPaddingHorizontal: number;
  readonly iconBtn: number;
}

export function controlSizes(tokens: Tokens, larger: boolean): ControlSizes {
  const s = tokens.size;
  return larger
    ? {
        btnMinHeight: s.bigBtnMinHeight,
        btnSmMinHeight: s.bigBtnSmMinHeight,
        btnSmPaddingHorizontal: s.bigBtnSmPaddingHorizontal,
        iconBtn: s.bigIconBtnWidth,
      }
    : {
        btnMinHeight: s.btnMinHeight,
        btnSmMinHeight: s.btnSmMinHeight,
        btnSmPaddingHorizontal: s.btnSmPaddingHorizontal,
        iconBtn: s.iconBtnWidth,
      };
}

/** The text style of a full button (`.btn`, `.twin2 .btn`, `.big .btn`). */
export function buttonTextStyle(theme: ThemeName, larger: boolean, twin: boolean): TextStyleKey {
  if (twin && (theme === 'spooky' || !larger)) return 'twin2Btn';
  return larger ? 'bigBtn' : 'btn';
}

export function useLargerButtons(): boolean {
  return useAccessStore((state) => state.largerButtons);
}

export function useControlSizes(): ControlSizes {
  const { tokens } = useTheme();
  const larger = useLargerButtons();
  return useMemo(() => controlSizes(tokens, larger), [tokens, larger]);
}
