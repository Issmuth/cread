/** `theme` v1: the saved theme, Spooky_Theme by default (`DEFAULT_THEME`). */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';
import type { ThemeName } from '@/theme/types';

import type { StoreSchema } from './envelope';
import { isOneOf, isRecord } from './guards';
import { DEFAULT_THEME } from './defaultTheme';
import { createPersistedStore } from './persistedStore';

export interface ThemeStoreState {
  name: ThemeName;
}

export const THEME_NAMES: readonly ThemeName[] = ['day', 'spooky'];

const isThemeName = isOneOf(THEME_NAMES);

export const themeSchema: StoreSchema<ThemeStoreState> = {
  key: 'cread.theme',
  version: 1,
  defaults: { name: DEFAULT_THEME },
  migrations: {},
  isValid: (state): state is ThemeStoreState => isRecord(state) && isThemeName(state.name),
};

export const useThemeStore = createPersistedStore(themeSchema, appKeyValueStore);
