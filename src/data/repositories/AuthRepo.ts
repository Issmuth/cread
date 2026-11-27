import type { AccountDeletionSummary, AccountEmail, AccountUpdate, AuthProvider, ProviderEntry, Session } from '@/domain';

/** Auth and account (Requirements 21, 65, 76.7, 76.9). */
export interface AuthRepo {
  /** Rejects `conflict` when an account with the email exists, compared ignoring case and outer spaces (21.14). */
  signUp(email: string, password: string): Promise<Session>;
  /** Rejects `invalid_input` when the email and password match no account, including empty fields (21.8). */
  logIn(email: string, password: string): Promise<Session>;
  /** The simulated Google or Apple sign-in (21.5, 76.9), from the Sign_Up_Screen unless `from` says otherwise. */
  signInWithProvider(provider: AuthProvider, from?: ProviderEntry): Promise<Session>;
  /** "Reset my password" (21.9). */
  requestPasswordReset(email: string): Promise<void>;
  /** "Email me a sign-in link" (21.10). */
  requestSignInLink(email: string): Promise<void>;
  /** "Save changes": the email and, when given, the new password (65.2). */
  updateAccount(update: AccountUpdate): Promise<void>;
  /** The signed-in account's email, unconfirmed after a change until its link is used (UI review). */
  accountEmail(): Promise<AccountEmail>;
  /** "Export my notes and words" (65.4). */
  requestExport(): Promise<void>;
  /** What the Delete_Sheet names (65.7). */
  deletionSummary(): Promise<AccountDeletionSummary>;
  /** "Delete everything" (65.8). */
  deleteAccount(): Promise<void>;
}
