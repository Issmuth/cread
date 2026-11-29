/**
 * Push notifications from the Cread_API (backend Requirements 29.1, 36.5; backend decision I67; task 16.4).
 *
 * - The phone's Expo push token is registered with `push.register` once notifications are allowed; the
 *   app asks for that permission where it already does (saving the reminder), never just for push.
 * - On log-out the token is removed with `push.unregister`, so the next reader of the phone gets none.
 * - A tapped notification carries `{ screen, params }`; a screen the app has is opened with `openScreen`.
 *
 * The token needs the build's EAS project id (`extra.eas.projectId`); without one there is no token
 * and nothing is registered.
 */
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { SCREENS, type ScreenId } from '@/navigation/screens';

import { isNativePlatform } from './results';

/** The Android channel Expo's push service delivers to when a message names none. */
export const PUSH_CHANNEL_ID = 'default';
const PUSH_CHANNEL_NAME = 'Friends, races and clubs';

/** What the app needs of the Client_Adapter to register a token. */
export interface PushBackend {
  extension(repo: 'push', method: string, args: unknown[]): Promise<unknown>;
}

export interface PushTarget {
  readonly screen: ScreenId;
  readonly params: Readonly<Record<string, string>>;
}

/** The screen a notification's data opens, or null for data that names no screen the app has. */
export function pushTargetOf(data: unknown): PushTarget | null {
  if (data === null || typeof data !== 'object') return null;
  const { screen, params } = data as { screen?: unknown; params?: unknown };
  if (typeof screen !== 'string' || !Object.hasOwn(SCREENS, screen)) return null;
  const clean: Record<string, string> = {};
  if (params !== null && typeof params === 'object')
    for (const [k, v] of Object.entries(params)) if (typeof v === 'string' && v !== '') clean[k] = v;
  return { screen: screen as ScreenId, params: clean };
}

/** The phone's Expo push token when notifications are allowed, else null. Never asks for permission. */
export async function allowedPushToken(): Promise<string | null> {
  if (!isNativePlatform()) return null;
  try {
    const status = await getPermissionsAsync();
    if (!(status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL)) return null;
    // Expo delivers Android pushes on the `default` channel; without it Android files them under
    // "Miscellaneous" (found on a device), so it is made with a name a reader recognises in Settings
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync(PUSH_CHANNEL_ID, { name: PUSH_CHANNEL_NAME, importance: AndroidImportance.DEFAULT });
    }
    return (await getExpoPushTokenAsync()).data;
  } catch {
    // no EAS project id, no Play services, or offline: try again on the next launch
    return null;
  }
}

let registered: string | null = null;

/** Registers the phone's token when it is allowed and not yet registered in this run. */
export async function registerPush(backend: PushBackend, token: () => Promise<string | null> = allowedPushToken): Promise<boolean> {
  const value = await token();
  if (value === null || value === registered) return false;
  await backend.extension('push', 'register', [value, Platform.OS === 'ios' ? 'ios' : 'android']);
  registered = value;
  return true;
}

/** Removes the phone's token before log-out; a failure is let go, as the server drops dead tokens anyway. */
export async function unregisterPush(backend: PushBackend, token: () => Promise<string | null> = allowedPushToken): Promise<void> {
  const value = registered ?? (await token());
  registered = null;
  if (value === null) return;
  await backend.extension('push', 'unregister', [value]).catch(() => undefined);
}

/** Test only. */
export function forgetRegisteredPushForTesting(): void {
  registered = null;
}
