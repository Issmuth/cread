/**
 * The settings the Repository_Layer keeps (63.3): privacy and notifications. Appearance, accessibility and the
 * reading aids are Local_Store state (`src/state/`).
 */
import type { ReaderSummary } from './readers';

export interface PrivacySettings {
  showPageToFriends: boolean;
  friendsSetCheckpoints: boolean;
  appearInLeague: boolean;
  showPaperShelf: boolean;
}

export interface NotificationSettings {
  nudges: boolean;
  checkpoints: boolean;
  kudos: boolean;
  swaps: boolean;
}

export interface AccountSettings {
  privacy: PrivacySettings;
  notifications: NotificationSettings;
}

/** A reader the User blocked, listed on the Account_Screen (55.6, 65.5). */
export type BlockedReader = ReaderSummary;

/** What the Delete_Sheet names (65.7). */
export interface AccountDeletionSummary {
  booksOnShelves: number;
  streak: number;
  seals: number;
  notes: number;
}
