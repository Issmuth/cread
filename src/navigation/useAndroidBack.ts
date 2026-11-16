/**
 * The Android back button (16.8, 16.9, 16.10, 16.13).
 *
 * - While a Bottom_Sheet is open, a handler added when it opened (so React Native calls it before the
 *   navigator's own) closes the sheet and keeps the screen; leaving takes a second press.
 * - Otherwise the press goes to the previous screen in the Navigation_History, else the Flow_Map Back
 *   target, else the fallback of 16.13, else the system (the home screen, the app kept running).
 *
 * The base handler goes back itself when it can, so it gives the same result whether React Native
 * calls it before or after the navigator's handler.
 */
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { closeTopSheet, useAnySheetOpen } from '@/components/sheets/sheetRegistry';

import { currentScreen, goBackFrom, useRootNavigation } from './navigator';

export function useAndroidBack(): void {
  const root = useRootNavigation();
  const sheetOpen = useAnySheetOpen();

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => closeTopSheet() || goBackFrom(currentScreen(root)),
    );
    return () => subscription.remove();
  }, [root]);

  useEffect(() => {
    if (!sheetOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', closeTopSheet);
    return () => subscription.remove();
  }, [sheetOpen]);
}
