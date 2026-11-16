import type { AccountSettings, NotificationSettings, PrivacySettings } from '@/domain';

/**
 * Privacy and notification settings (Requirement 63.2, 63.3, 63.7). Appearance, accessibility and the
 * reading aids are Local_Store state.
 */
export interface SettingsRepo {
  get(): Promise<AccountSettings>;
  setPrivacy(key: keyof PrivacySettings, on: boolean): Promise<AccountSettings>;
  setNotification(key: keyof NotificationSettings, on: boolean): Promise<AccountSettings>;
}
