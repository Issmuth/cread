import { unavailableError } from '@/data/mock/latency';

import { describeRepoContract, expectRepoError, missingMethods, REPO_INTERFACE_NAMES, REPO_METHODS, REPO_NAMES } from './contract';
import { isRepoError, REPO_ERROR_CODES, RepoError, type SealRepo, type SettingsRepo } from './index';

describe('RepoError', () => {
  it.each(REPO_ERROR_CODES)('carries the %s code and is an Error', (code) => {
    const error = new RepoError(code);
    expect(error).toBeInstanceOf(RepoError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('RepoError');
    expect(error.code).toBe(code);
    expect(error.message.length).toBeGreaterThan(0);
  });

  it('keeps a given message', () => {
    expect(new RepoError('conflict', 'Email taken').message).toBe('Email taken');
  });

  it('rejects a promise as a typed error (74.3)', async () => {
    await expect(Promise.reject(new RepoError('not_found'))).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('isRepoError', () => {
  it('recognises a RepoError and any Error carrying a known code', () => {
    expect(isRepoError(new RepoError('limit_reached'))).toBe(true);
    expect(isRepoError(unavailableError())).toBe(true);
  });

  it('refuses errors without a known code and non-errors', () => {
    expect(isRepoError(new Error('plain'))).toBe(false);
    expect(isRepoError(Object.assign(new Error('odd'), { code: 'teapot' }))).toBe(false);
    expect(isRepoError({ code: 'conflict', message: 'not an Error' })).toBe(false);
    expect(isRepoError(null)).toBe(false);
    expect(isRepoError('conflict')).toBe(false);
  });
});

describe('repository method tables', () => {
  it('name the 22 interfaces of the design (74.1)', () => {
    expect(REPO_NAMES.map((n) => REPO_INTERFACE_NAMES[n])).toEqual([
      'AuthRepo',
      'ProfileRepo',
      'CatalogueRepo',
      'ShelfRepo',
      'ReadingRepo',
      'StreakRepo',
      'QuestRepo',
      'InboxRepo',
      'RaceRepo',
      'CheckpointRepo',
      'LeagueRepo',
      'NoteRepo',
      'WordRepo',
      'ClubRepo',
      'FriendRepo',
      'FeedRepo',
      'ExchangeRepo',
      'SwapRepo',
      'ChatRepo',
      'PlaceRepo',
      'SealRepo',
      'SettingsRepo',
    ]);
    for (const name of REPO_NAMES) expect(Object.keys(REPO_METHODS[name]).length).toBeGreaterThan(0);
  });

  it('find methods on the prototype and report the missing ones', () => {
    class Seals implements SealRepo {
      async list() {
        return [];
      }
    }
    expect(missingMethods('seal', new Seals())).toEqual([]);
    expect(missingMethods('settings', { get: async () => undefined })).toEqual(['setPrivacy', 'setNotification']);
  });
});

describe('expectRepoError', () => {
  it('passes for a rejection with the code', async () => {
    await expectRepoError(Promise.reject(new RepoError('conflict')), 'conflict');
  });

  it('fails for a resolved call, another code or a plain error', async () => {
    await expect(expectRepoError(Promise.resolve(1), 'conflict')).rejects.toThrow();
    await expect(expectRepoError(Promise.reject(new RepoError('not_found')), 'conflict')).rejects.toThrow();
    await expect(expectRepoError(Promise.reject(new Error('x')), 'conflict')).rejects.toThrow();
  });
});

/** A small in-memory SettingsRepo, used to exercise the contract helper itself. */
function createSettingsRepo(): SettingsRepo {
  const settings = {
    privacy: { showPageToFriends: true, friendsSetCheckpoints: true, appearInLeague: true, showPaperShelf: true },
    notifications: { nudges: true, checkpoints: true, kudos: false, swaps: true },
  };
  const copy = () => ({ privacy: { ...settings.privacy }, notifications: { ...settings.notifications } });
  return {
    get: async () => copy(),
    setPrivacy: async (key, on) => {
      settings.privacy[key] = on;
      return copy();
    },
    setNotification: async (key, on) => {
      if (!(key in settings.notifications)) throw new RepoError('invalid_input');
      settings.notifications[key] = on;
      return copy();
    },
  };
}

let factoryCalls = 0;
describeRepoContract(
  'settings',
  () => {
    factoryCalls += 1;
    return createSettingsRepo();
  },
  {
    settings: (ctx) => {
      it('saves a privacy setting', async () => {
        const saved = await ctx.repo().setPrivacy('showPaperShelf', false);
        expect(saved.privacy.showPaperShelf).toBe(false);
      });
      it('gets a fresh repository for each test', async () => {
        expect((await ctx.repo().get()).privacy.showPaperShelf).toBe(true);
        expect(factoryCalls).toBe(3);
      });
      it('rejects an unknown key with invalid_input', async () => {
        await expectRepoError(ctx.repo().setNotification('teapot' as 'kudos', true), 'invalid_input');
      });
    },
  }
);
