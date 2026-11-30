import type { MyProfile, NameCheckResult, ReaderCard, ReaderCardUpdate } from '@/domain';

/** Profiles and reader cards (Requirements 22, 26, 61). */
export interface ProfileRepo {
  /**
   * The Name_Check for a Trimmed_Name of 3 or more characters: free unless another member has the name
   * (22.4, 22.5). The User's own saved name counts as free (26.8).
   */
  checkName(trimmed: string): Promise<NameCheckResult>;
  /** "Stamp my card" / "Save my card". Rejects `conflict` when another member has the name (22.4, 22.11). */
  saveCard(card: ReaderCardUpdate): Promise<void>;
  getCard(): Promise<ReaderCard>;
  /** The Profile_Screen's card and counts (61.1, 61.3). */
  getMyProfile(): Promise<MyProfile>;
  /**
   * The end of onboarding, at the First_Book_Screen's "Start reading" or "Browse the library": the
   * account counts as onboarded from here on every phone (backend decision I22). Idempotent.
   */
  finishOnboarding(): Promise<void>;
}
