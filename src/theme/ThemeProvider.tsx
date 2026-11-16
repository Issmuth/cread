/**
 * Theme_System context (3.6, 3.7, 2.5, 4.9).
 *
 * The provider reads the persisted theme store, so the first frame uses the saved theme (or the
 * Day_Theme default) with no transition, and a theme change is one store write that re-renders
 * every mounted consumer in one commit without unmounting anything. The operating system's
 * appearance is never read for colours. The root view background and the system bar fallback
 * follow the active `paper`.
 */
import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { useThemeStore } from '@/state/theme';

import { startSystemBars, systemBars } from './systemBarsController';
import { TOKENS, type Tokens } from './tokens';
import type { ThemeName } from './types';

export interface ActiveTheme {
  readonly name: ThemeName;
  readonly tokens: Tokens;
}

const ThemeContext = createContext<ActiveTheme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const name = useThemeStore((state) => state.name);
  const value = useMemo<ActiveTheme>(() => ({ name, tokens: TOKENS[name] }), [name]);
  const paper = value.tokens.colour.paper;

  useEffect(() => {
    systemBars.setFallback({ top: paper, bottom: paper });
    startSystemBars();
    SystemUI.setBackgroundColorAsync(paper).catch((error: unknown) => {
      console.warn('[Theme_System] could not set the root background colour', error);
    });
  }, [paper]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ActiveTheme {
  const theme = useContext(ThemeContext);
  if (theme === null) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}

export function useTokens(): Tokens {
  return useTheme().tokens;
}
