/**
 * `LaunchEffects`: the root layout's navigation effects, mounted once beside the root stack: the
 * splash release (2.4, 2.8, 2.9), the Android back button (16.8 to 16.10, 16.13) and the Lapsed_Screen
 * launch check (28.15), the Daily parts notification and the return to Welcome when the server ends the
 * session. Draws nothing.
 */
import { usePathname } from 'expo-router';

import { screenOfRouteName } from './history';
import { BACKEND } from '@/data/registry';
import { useLiveChannel } from '@/query/live';

import { useAndroidBack } from './useAndroidBack';
import { usePushNotifications } from './usePushNotifications';
import { useDailyPartsNotification } from './useDailyPartsNotification';
import { useLapsedLaunchCheck } from './useLapsedLaunchCheck';
import { useSignedOutGuard } from './useSignedOutGuard';
import { useSplashRelease } from './splash';

export function LaunchEffects() {
  // `/today` → `today`; the launch route `/` is not a screen.
  const screen = screenOfRouteName(usePathname());
  useSplashRelease(screen !== null);
  useAndroidBack();
  useLiveChannel(BACKEND.kind === 'http' ? BACKEND.apiUrl : null);
  usePushNotifications();
  useLapsedLaunchCheck(screen);
  useDailyPartsNotification();
  useSignedOutGuard();
  return null;
}
