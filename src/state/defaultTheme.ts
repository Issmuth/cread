/**
 * The theme a fresh install opens in: Spooky_Theme (user decision, 2026-12-01). Its own module so the
 * Test_Suite, written against the Day_Theme, can keep day as its starting theme (`jest.setup.ts`).
 */
import type { ThemeName } from '@/theme/types';

export const DEFAULT_THEME: ThemeName = 'spooky';
