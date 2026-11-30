/** Auth and account, profile and reader card, privacy and notification settings. */
import type {
  AccountDeletionSummary,
  AccountEmail,
  AccountSettings,
  AccountUpdate,
  AuthProvider,
  MyProfile,
  NameCheckResult,
  NotificationSettings,
  PrivacySettings,
  ProviderEntry,
  ReaderCard,
  ReaderCardUpdate,
  Session,
} from '@/domain';

import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

interface Credentials {
  readonly email: string;
  readonly password: string;
}

// auth

export function useDeletionSummary(options?: Opts<AccountDeletionSummary>) {
  return useRepoQuery(keys.auth.deletionSummary(), (r) => r.auth.deletionSummary(), options);
}

export function useSignUpMutation() {
  return useRepoMutation('auth.signUp', (r, v: Credentials): Promise<Session> => r.auth.signUp(v.email, v.password));
}

export function useLogInMutation() {
  return useRepoMutation('auth.logIn', (r, v: Credentials): Promise<Session> => r.auth.logIn(v.email, v.password));
}

export function useSignInWithProviderMutation() {
  return useRepoMutation('auth.signInWithProvider', (r, v: { provider: AuthProvider; from: ProviderEntry }) =>
    r.auth.signInWithProvider(v.provider, v.from),
  );
}

export function useRequestPasswordResetMutation() {
  return useRepoMutation('auth.requestPasswordReset', (r, email: string) => r.auth.requestPasswordReset(email));
}

export function useRequestSignInLinkMutation() {
  return useRepoMutation('auth.requestSignInLink', (r, email: string) => r.auth.requestSignInLink(email));
}

export function useUpdateAccountMutation() {
  return useRepoMutation('auth.updateAccount', (r, update: AccountUpdate) => r.auth.updateAccount(update));
}

export function useAccountEmail(options?: Opts<AccountEmail>) {
  return useRepoQuery(keys.auth.email(), (r) => r.auth.accountEmail(), options);
}

export function useRequestExportMutation() {
  return useRepoMutation('auth.requestExport', (r, _: void) => r.auth.requestExport());
}

export function useDeleteAccountMutation() {
  return useRepoMutation('auth.deleteAccount', (r, _: void) => r.auth.deleteAccount());
}

// profile

/** The Name_Check of a trimmed name (22.3 to 22.5); a query so "Try again" can refetch it (22.14). */
export function useNameCheck(trimmed: string, options?: Opts<NameCheckResult>) {
  return useRepoQuery(keys.profile.nameCheck(trimmed), (r) => r.profile.checkName(trimmed), options);
}

export function useReaderCard(options?: Opts<ReaderCard>) {
  return useRepoQuery(keys.profile.card(), (r) => r.profile.getCard(), options);
}

export function useMyProfile(options?: Opts<MyProfile>) {
  return useRepoQuery(keys.profile.mine(), (r) => r.profile.getMyProfile(), options);
}

export function useSaveCardMutation() {
  return useRepoMutation('profile.saveCard', (r, card: ReaderCardUpdate) => r.profile.saveCard(card));
}

/** The end of onboarding on the account (backend decision I22). */
export function useFinishOnboardingMutation() {
  return useRepoMutation('profile.finishOnboarding', (r) => r.profile.finishOnboarding());
}

// settings

export function useAccountSettings(options?: Opts<AccountSettings>) {
  return useRepoQuery(keys.settings.account(), (r) => r.settings.get(), options);
}

export function useSetPrivacyMutation() {
  return useRepoMutation('settings.setPrivacy', (r, v: { readonly key: keyof PrivacySettings; readonly on: boolean }) =>
    r.settings.setPrivacy(v.key, v.on),
  );
}

export function useSetNotificationMutation() {
  return useRepoMutation(
    'settings.setNotification',
    (r, v: { readonly key: keyof NotificationSettings; readonly on: boolean }) => r.settings.setNotification(v.key, v.on),
  );
}
