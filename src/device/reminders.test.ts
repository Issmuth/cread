import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { cancelReminder, parseClockTime, REMINDER_ID, scheduleReminder } from './reminders';

jest.mock('expo-notifications', () => {
  const granted = { status: 'granted', granted: true, canAskAgain: true, expires: 'never' };
  return {
    __esModule: true,
    IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
    AndroidImportance: { DEFAULT: 5 },
    SchedulableTriggerInputTypes: { DAILY: 'daily' },
    getPermissionsAsync: jest.fn(async () => granted),
    requestPermissionsAsync: jest.fn(async () => granted),
    setNotificationChannelAsync: jest.fn(async () => null),
    scheduleNotificationAsync: jest.fn(async () => 'cread.reminder'),
    cancelScheduledNotificationAsync: jest.fn(async () => {}),
  };
});

const notifications = jest.mocked(Notifications);
const undetermined = {
  status: 'undetermined',
  granted: false,
  canAskAgain: true,
  expires: 'never',
} as unknown as Notifications.NotificationPermissionsStatus;
const denied = {
  status: 'denied',
  granted: false,
  canAskAgain: false,
  expires: 'never',
} as unknown as Notifications.NotificationPermissionsStatus;

const content = {
  time: '21:00',
  title: 'Cread · 21:00',
  body: 'Your book is open where you left it. Ten minutes keep your candle lit.',
};

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('parseClockTime', () => {
  it('reads 24-hour times and rejects anything else', () => {
    expect(parseClockTime('07:30')).toEqual({ hour: 7, minute: 30 });
    expect(parseClockTime('21:00')).toEqual({ hour: 21, minute: 0 });
    expect(parseClockTime('24:00')).toBeNull();
    expect(parseClockTime('7:30')).toBeNull();
  });
});

describe('scheduleReminder', () => {
  it('replaces any earlier reminder with one daily reminder at the chosen time', async () => {
    await expect(scheduleReminder(content)).resolves.toEqual({ kind: 'ok' });
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(REMINDER_ID);
    expect(notifications.cancelScheduledNotificationAsync.mock.invocationCallOrder[0]).toBeLessThan(
      notifications.scheduleNotificationAsync.mock.invocationCallOrder[0]
    );
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: REMINDER_ID,
      content: { title: content.title, body: content.body },
      trigger: { type: 'daily', hour: 21, minute: 0, channelId: 'reminder' },
    });
  });

  it('asks for permission at the moment of saving', async () => {
    notifications.getPermissionsAsync.mockResolvedValueOnce(undetermined);
    await expect(scheduleReminder(content)).resolves.toEqual({ kind: 'ok' });
    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('returns denied and schedules nothing when permission is refused', async () => {
    notifications.getPermissionsAsync.mockResolvedValueOnce(denied);
    notifications.requestPermissionsAsync.mockResolvedValueOnce(denied);
    await expect(scheduleReminder(content)).resolves.toEqual({ kind: 'denied' });
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('creates the Android channel before asking', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await scheduleReminder(content);
    expect(notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'reminder',
      expect.objectContaining({ name: 'Cread' })
    );
    expect(notifications.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      notifications.getPermissionsAsync.mock.invocationCallOrder[0]
    );
  });

  it('is unavailable on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await expect(scheduleReminder(content)).resolves.toEqual({ kind: 'unavailable' });
    await expect(cancelReminder()).resolves.toEqual({ kind: 'unavailable' });
  });
});

describe('cancelReminder', () => {
  it('cancels the reminder without asking for permission', async () => {
    await expect(cancelReminder()).resolves.toEqual({ kind: 'ok' });
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(REMINDER_ID);
    expect(notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });
});
