/**
 * Seed_Data: account settings, the User's totals and the quest progress the Prototype prints.
 *
 * Sources:
 * - Privacy and notifications: design/index.html lines 1580-1608 (#settings switches).
 * - Totals: design/index.html lines 1475-1476 (#profile: 612 pages read, 91 % checkpoints passed).
 * - "Read 60 pages with PixelPioneer", 41/60: design/index.html line 386 (#quests).
 */
import type { AccountSettings } from '@/domain';
import type { QuestsRecord, UserTotalsRecord } from '../graph';
import { R } from './readers';

export const SETTINGS: AccountSettings = {
  privacy: {
    showPageToFriends: true,
    friendsSetCheckpoints: true,
    appearInLeague: true,
    showPaperShelf: true,
  },
  notifications: {
    nudges: true,
    checkpoints: true,
    kudos: false,
    swaps: true,
  },
};

export const TOTALS: UserTotalsRecord = { pagesRead: 612, checkpointsPassedPct: 91 };

/** The read-together quest as printed; `buildSeedGraph` dates it today. */
export const QUESTS: { readTogether: Omit<QuestsRecord['readTogether'], 'on'> } = {
  // 41 of 60 on the Demo_Date: the User's 8 pages today and PixelPioneer's 33
  readTogether: { partner: R.pixel, progress: 41, target: 60, partnerProgress: 33 },
};
