/** Contract cases for AuthRepo, ProfileRepo, SettingsRepo and SealRepo (UI Requirements 21, 22, 26, 61 to 65). */
import { expectRepoError } from '../expectRepoError';
import type { ContractCaseTable } from '../cases';
import { SEED } from '../seedFacts';

export const ACCOUNT_CASES: ContractCaseTable = {
  auth: (ctx) => {
    it('creates an account and refuses its email again, ignoring case and outer spaces (21.14)', async () => {
      const session = await ctx.repo().signUp('new.reader@mail.example', 'a long password');
      expect(session).toEqual({
        signedIn: true,
        onboardingDone: false,
        email: 'new.reader@mail.example',
      });
      await expectRepoError(ctx.repo().signUp('  NEW.reader@mail.example ', 'another password'), 'conflict');
    });

    it('refuses a short password and a malformed email with invalid_input (21.2)', async () => {
      await expectRepoError(ctx.repo().signUp('short@mail.example', 'seven77'), 'invalid_input');
      await expectRepoError(ctx.repo().signUp('not an email', 'a long password'), 'invalid_input');
    });

    it('logs in to the seeded account, ignoring the email case, as a reader who finished onboarding', async () => {
      const session = await ctx.repo().logIn(SEED.account.email.toUpperCase(), SEED.account.password);
      expect(session).toEqual({
        signedIn: true,
        onboardingDone: true,
        email: SEED.account.email,
      });
    });

    it('refuses a wrong password, an unknown email and empty fields with invalid_input (21.8)', async () => {
      await expectRepoError(ctx.repo().logIn(SEED.account.email, 'not the password'), 'invalid_input');
      await expectRepoError(ctx.repo().logIn('nobody@mail.example', SEED.account.password), 'invalid_input');
      await expectRepoError(ctx.repo().logIn('', ''), 'invalid_input');
    });

    it('answers a reset and a sign-in link the same for known and unknown emails (21.9, 21.10)', async () => {
      await expect(ctx.repo().requestPasswordReset(SEED.account.email)).resolves.toBeUndefined();
      await expect(ctx.repo().requestPasswordReset('nobody@mail.example')).resolves.toBeUndefined();
      await expect(ctx.repo().requestSignInLink('nobody@mail.example')).resolves.toBeUndefined();
      await expectRepoError(ctx.repo().requestSignInLink('not an email'), 'invalid_input');
    });

    it('reports the account email, unconfirmed after a change (65.2)', async () => {
      expect(await ctx.repo().accountEmail()).toEqual({
        email: SEED.account.email,
        confirmed: true,
      });
      await ctx.repo().updateAccount({
        email: 'corvid@elsewhere.example',
        currentPassword: SEED.account.password,
      });
      expect(await ctx.repo().accountEmail()).toEqual({
        email: 'corvid@elsewhere.example',
        confirmed: false,
      });
    });

    it('changes nothing without the current password (UI review)', async () => {
      await expectRepoError(
        ctx.repo().updateAccount({
          email: 'corvid@elsewhere.example',
          currentPassword: 'wrong one',
        }),
        'invalid_input'
      );
      expect(await ctx.repo().accountEmail()).toEqual({
        email: SEED.account.email,
        confirmed: true,
      });
    });

    it('names what deletion removes (65.7)', async () => {
      const summary = await ctx.repo().deletionSummary();
      expect(summary.streak).toBe(SEED.streak.current);
      expect(summary.booksOnShelves).toBeGreaterThan(0);
      expect(summary.notes).toBeGreaterThanOrEqual(1);
    });

    it('takes an export request (65.4)', async () => {
      await expect(ctx.repo().requestExport()).resolves.toBeUndefined();
    });
  },

  profile: (ctx) => {
    it('serves the seeded card', async () => {
      expect(await ctx.repo().getCard()).toMatchObject({
        name: SEED.account.name,
        readerNo: SEED.account.readerNo,
        memberSince: SEED.account.memberSince,
      });
    });

    it('reports a member’s name as taken ignoring case, and the reader’s own as free (22.4, 26.8)', async () => {
      expect(await ctx.repo().checkName('IRISFTW')).toEqual({ free: false });
      expect(await ctx.repo().checkName(SEED.account.name.toUpperCase())).toEqual({ free: true });
      expect(await ctx.repo().checkName('an unheard of name')).toEqual({
        free: true,
      });
      await expectRepoError(ctx.repo().checkName('ab'), 'invalid_input');
    });

    it('saves the card, and refuses a member’s name with conflict (22.11)', async () => {
      await ctx.repo().saveCard({
        name: 'Raven Quill',
        face: { kind: 'colour', colour: 'moss' },
      });
      expect(await ctx.repo().getCard()).toMatchObject({
        name: 'Raven Quill',
        face: { kind: 'colour', colour: 'moss' },
      });
      await expectRepoError(ctx.repo().saveCard({ name: 'irisftw', face: { kind: 'photo' } }), 'conflict');
    });

    it('counts the profile (61.1, 61.3)', async () => {
      const profile = await ctx.repo().getMyProfile();
      expect(profile.league).toEqual(SEED.league);
      expect(profile.streak).toBe(SEED.streak.current);
      expect(profile.booksFinished).toBe(SEED.library.finishedCount);
      expect(profile.friends).toBe(SEED.friends.length);
    });

    it('finishes onboarding, again without harm (backend decision I22)', async () => {
      await ctx.repo().finishOnboarding();
      await ctx.repo().finishOnboarding();
      expect((await ctx.repo().getCard()).name).toBeTruthy();
    });
  },

  settings: (ctx) => {
    it('serves the settings and saves each switch (63.2, 63.3)', async () => {
      const before = await ctx.repo().get();
      expect(before.privacy.appearInLeague).toBe(true);
      const after = await ctx.repo().setPrivacy('appearInLeague', false);
      expect(after.privacy.appearInLeague).toBe(false);
      expect((await ctx.repo().setNotification('kudos', true)).notifications.kudos).toBe(true);
      expect(await ctx.repo().get()).toMatchObject({
        privacy: { appearInLeague: false },
        notifications: { kudos: true },
      });
    });
  },

  seal: (ctx) => {
    it('lists the 24 seals (62.1)', async () => {
      expect(await ctx.repo().list()).toHaveLength(SEED.seals);
    });
  },
};
