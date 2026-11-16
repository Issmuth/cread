/** `t(key, params)` bound to the active theme; re-renders when the theme changes (5.10). */
import { useMemo } from 'react';

import { useThemeStore } from '@/state/theme';

import { copyFor, type CopyLookup } from './lookup';

export function useCopy(): CopyLookup {
  const theme = useThemeStore((state) => state.name);
  return useMemo(() => copyFor(theme), [theme]);
}
