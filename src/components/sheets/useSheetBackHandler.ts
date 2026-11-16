/**
 * `useSheetBackHandler()`: while mounted, the Android back button closes the open Bottom_Sheet and
 * keeps the current screen (16.10). With no sheet open the press passes on to the next handler (the
 * navigator's back, or the fallbacks of 16.13). React Native calls the latest added handler first.
 */
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { closeTopSheet } from './sheetRegistry';

export function useSheetBackHandler(): void {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', closeTopSheet);
    return () => subscription.remove();
  }, []);
}
