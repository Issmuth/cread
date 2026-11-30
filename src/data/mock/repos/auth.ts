/**
 * AuthRepo on the Mock_Backend (Requirements 21, 65, 76.7, 76.9).
 *
 * Log-in accepts the seeded account and any account created on the device: the email is compared
 * ignoring letter case and outer spaces, the password exactly (21.7). Google and Apple sign-in,
 * the reset and sign-in links and the export succeed after the delay (76.9). Deleting the account
 * puts back a fresh Seed_Data graph without the deleted device account (77.1).
 */
import type { AccountDeletionSummary, AccountEmail, AccountUpdate, AuthProvider, ProviderEntry, Session } from '@/domain';
import { computeStreak } from '@/engines/streak';
import { isValidEmail } from '@/engines/format';

import type { AuthRepo } from '../../repositories';
import { fail, mutate, replaceGraph, type MockContext } from '../context';
import type { MockGraph } from '../graph';

/** The shortest password "Create account" and "Save changes" take (21.2, 65.3). */
export const MIN_PASSWORD_LENGTH = 8;
/** The longest email and password the fields accept (21.1). */
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PASSWORD_LENGTH = 128;

export const normaliseEmail = (email: string): string => email.trim().toLowerCase();

interface Credentials {
  email: string;
  password: string;
}

function accounts(g: MockGraph): Credentials[] {
  return [{ email: g.account.email, password: g.account.password }, ...g.deviceAccounts];
}

function findAccount(g: MockGraph, email: string): Credentials | undefined {
  const key = normaliseEmail(email);
  return accounts(g).find((a) => normaliseEmail(a.email) === key);
}

function checkEmail(email: string): string {
  const trimmed = email.trim();
  if (trimmed.length > MAX_EMAIL_LENGTH || !isValidEmail(trimmed)) fail('invalid_input', 'The email is not valid');
  return trimmed;
}

function checkPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    fail('invalid_input', `The password needs ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`);
  }
}

/** The signed-in account's email, or the seeded account's before any sign-in. */
const currentEmail = (g: MockGraph): string => g.signedInEmail ?? g.account.email;

export function createAuthRepo(ctx: MockContext): AuthRepo {
  return {
    async signUp(email: string, password: string): Promise<Session> {
      const trimmed = checkEmail(email);
      checkPassword(password);
      return mutate(ctx, (g) => {
        if (findAccount(g, trimmed)) fail('conflict', 'An account with this email exists');
        g.deviceAccounts.push({ email: trimmed, password });
        g.signedInEmail = trimmed;
        return { signedIn: true, onboardingDone: false, email: trimmed };
      });
    },

    async logIn(email: string, password: string): Promise<Session> {
      const account = findAccount(ctx.store.get(), email);
      if (email.trim() === '' || password === '' || !account || account.password !== password) {
        fail('invalid_input', 'The email and password match no account');
      }
      return mutate(ctx, (g) => {
        g.signedInEmail = account.email;
        return { signedIn: true, onboardingDone: true, email: account.email };
      });
    },

    async signInWithProvider(provider: AuthProvider, from: ProviderEntry = 'signUp'): Promise<Session> {
      if (provider !== 'google' && provider !== 'apple') fail('invalid_input', 'Unknown sign-in provider');
      // The simulated provider signs in to the seeded account (76.9): from the Sign_Up_Screen with
      // onboarding still to do (21.5), from the Log_In_Screen as the reader it already is.
      return mutate(ctx, (g) => {
        g.signedInEmail = g.account.email;
        return { signedIn: true, onboardingDone: from === 'logIn', email: g.account.email };
      });
    },

    async requestPasswordReset(email: string): Promise<void> {
      checkEmail(email);
    },

    async requestSignInLink(email: string): Promise<void> {
      checkEmail(email);
    },

    async updateAccount(update: AccountUpdate): Promise<void> {
      const email = checkEmail(update.email);
      if (update.newPassword !== undefined) checkPassword(update.newPassword);
      await mutate(ctx, (g) => {
        const was = normaliseEmail(currentEmail(g));
        const other = findAccount(g, email);
        if (other && normaliseEmail(other.email) !== was) fail('conflict', 'An account with this email exists');
        const target =
          normaliseEmail(g.account.email) === was ? g.account : g.deviceAccounts.find((a) => normaliseEmail(a.email) === was);
        if (!target) fail('not_found', 'The signed-in account was not found');
        // nothing changes without the password the account has now (UI review)
        if (update.currentPassword !== target.password) fail('invalid_input', 'The current password is wrong');
        if (normaliseEmail(email) !== was) g.unconfirmedEmail = email;
        target.email = email;
        if (update.newPassword !== undefined) target.password = update.newPassword;
        g.signedInEmail = email;
      });
    },

    async accountEmail(): Promise<AccountEmail> {
      const g = ctx.store.get();
      const email = currentEmail(g);
      return { email, confirmed: g.unconfirmedEmail === undefined || normaliseEmail(g.unconfirmedEmail) !== normaliseEmail(email) };
    },

    async requestExport(): Promise<void> {},

    async deletionSummary(): Promise<AccountDeletionSummary> {
      const g = ctx.store.get();
      const shelved = new Set([
        ...g.library.reading,
        ...g.library.finished.map((f) => f.bookId),
        ...g.library.upNext.day,
        ...g.library.upNext.night,
      ]);
      return {
        booksOnShelves: shelved.size,
        streak: computeStreak(g.streak, ctx.clock.now()).current,
        seals: g.seals.filter((s) => s.pressed).length,
        notes: g.notes.filter((n) => n.author === g.userId).length,
      };
    },

    async deleteAccount(): Promise<void> {
      const g = ctx.store.get();
      const gone = normaliseEmail(currentEmail(g));
      const fresh = ctx.seed();
      fresh.deviceAccounts = g.deviceAccounts.filter((a) => normaliseEmail(a.email) !== gone);
      await replaceGraph(ctx, fresh);
    },
  };
}
