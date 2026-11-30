/**
 * The daily Reminder_Notification with `expo-notifications` (24.8, 24.9, 24.10, 80.4).
 * At most one is scheduled at any moment: it always uses the same identifier, and every schedule
 * cancels the earlier one first. Notification permission is asked at the moment of saving (80.2);
 * a refusal, now or earlier, returns `denied` and schedules nothing (24.10).
 * Local notifications exist on iOS and Android only; on web the result is `unavailable`.
 */
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

import {
  DENIED,
  failed,
  isNativePlatform,
  UNAVAILABLE,
  type Denied,
  type Failed,
  type Unavailable,
} from './results';

export const REMINDER_ID = 'cread.reminder';
/** The morning Daily parts notification, kept apart from the Reminder_Notification. */
export const DAILY_PART_ID = 'cread.dailyPart';
/** Android channel. Its name, shown in the system settings, is the app name the notification title starts with. */
export const REMINDER_CHANNEL_ID = 'reminder';
const REMINDER_CHANNEL_NAME = 'Cread';

export type ReminderResult = { kind: 'ok' } | Denied | Failed | Unavailable;

export type ReminderContent = {
  /** 24-hour "HH:MM" local time. */
  time: string;
  /** "Cread · {time}" (24.8). */
  title: string;
  /** The Notification_Preview body in the wording of the active theme (24.8). */
  body: string;
};

/** `true` where the build can schedule local notifications. */
export function remindersAvailable(): boolean {
  return isNativePlatform();
}

/** Hour and minute of a 24-hour "HH:MM" time, or `null` when it is not one. */
export function parseClockTime(time: string): { hour: number; minute: number } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (match === null) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function allowed(status: NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

async function askNotificationPermission(): Promise<boolean> {
  try {
    // Android 13 shows the permission prompt only once a channel exists.
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: REMINDER_CHANNEL_NAME,
        importance: AndroidImportance.DEFAULT,
      });
    }
    if (allowed(await getPermissionsAsync())) return true;
    return allowed(
      await requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      })
    );
  } catch {
    return false;
  }
}

/** Cancels the Reminder_Notification (or the notification `id` names), leaving none scheduled (24.9). */
export async function cancelReminder(id: string = REMINDER_ID): Promise<ReminderResult> {
  if (!remindersAvailable()) return UNAVAILABLE;
  try {
    await cancelScheduledNotificationAsync(id);
    return { kind: 'ok' };
  } catch (error) {
    return failed(error);
  }
}

/**
 * Replaces any earlier Reminder_Notification with one that repeats every day at `content.time` in
 * the device's local time (24.8). `id` names another daily notification (the Daily parts one).
 */
export async function scheduleReminder(content: ReminderContent, id: string = REMINDER_ID): Promise<ReminderResult> {
  if (!remindersAvailable()) return UNAVAILABLE;
  const at = parseClockTime(content.time);
  if (at === null) return failed(new Error(`Not a 24-hour time: ${content.time}`));
  if (!(await askNotificationPermission())) return DENIED;
  try {
    await cancelScheduledNotificationAsync(id);
    await scheduleNotificationAsync({
      identifier: id,
      content: { title: content.title, body: content.body },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: at.hour,
        minute: at.minute,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
    return { kind: 'ok' };
  } catch (error) {
    return failed(error);
  }
}
