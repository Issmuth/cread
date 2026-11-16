/**
 * SettingsRepo on the Mock_Backend (Requirement 63.2, 63.3). "Show my paper shelf" also gates the
 * Exchange_Rules (63.7, see `exchangeState.ts`).
 */
import type { AccountSettings, NotificationSettings, PrivacySettings } from '@/domain';
import type { SettingsRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
const PRIVACY_KEYS: readonly (keyof PrivacySettings)[] = [
  'showPageToFriends',
  'friendsSetCheckpoints',
  'appearInLeague',
  'showPaperShelf',
];
const NOTIFICATION_KEYS: readonly (keyof NotificationSettings)[] = ['nudges', 'checkpoints', 'kudos', 'swaps'];
export function createSettingsRepo(ctx: MockContext): SettingsRepo {
  return {
    async get(): Promise<AccountSettings> {
      return ctx.store.get().settings;
    },
    async setPrivacy(key: keyof PrivacySettings, on: boolean): Promise<AccountSettings> {
      if (!PRIVACY_KEYS.includes(key)) fail('invalid_input', `Unknown privacy setting "${String(key)}"`);
      return mutate(ctx, (g) => {
        g.settings.privacy[key] = on;
        return g.settings;
      });
    },
    async setNotification(key: keyof NotificationSettings, on: boolean): Promise<AccountSettings> {
      if (!NOTIFICATION_KEYS.includes(key)) fail('invalid_input', `Unknown notification setting "${String(key)}"`);
      return mutate(ctx, (g) => {
        g.settings.notifications[key] = on;
        return g.settings;
      });
    },
  };
}
