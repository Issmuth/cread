/**
 * Push in the running app (task 16.4): the phone's token is registered while the reader is signed in to
 * the Cread_API (again on each return to the foreground, in case permission was given meanwhile), and a
 * tapped notification opens its screen. A local notification's tap (the reminder) names no screen and is
 * left to the app's own handling.
 */
import { addNotificationResponseReceivedListener, getLastNotificationResponseAsync, type NotificationResponse } from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { appHttpClient } from '@/data/registry';
import { isNativePlatform } from '@/device/results';
import { pushTargetOf, registerPush } from '@/device/push';
import { useRepositoriesReady } from '@/query/ready';
import { useSessionStore } from '@/state/session';

import { useOpen } from './navigator';

export function usePushNotifications(): void {
  const open = useOpen();
  const signedIn = useSessionStore((s) => s.signedIn);
  // the Client_Adapter exists once the repositories are built, which may be after the first render: without
  // waiting, a launch already signed in never registered (found on a device: no channel, no registration)
  const ready = useRepositoriesReady();

  useEffect(() => {
    const http = appHttpClient();
    if (!ready || http === null || !signedIn || !isNativePlatform()) return;
    const register = () => void registerPush(http).catch(() => undefined);
    register();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && register());
    return () => sub.remove();
  }, [ready, signedIn]);

  useEffect(() => {
    if (!ready || appHttpClient() === null || !signedIn || !isNativePlatform()) return;
    const go = (response: NotificationResponse | null) => {
      const target = pushTargetOf(response?.notification.request.content.data);
      if (target !== null) open(target.screen, target.params);
    };
    // a tap that launched the app
    void getLastNotificationResponseAsync().then(go).catch(() => undefined);
    const sub = addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  }, [ready, open, signedIn]);
}
