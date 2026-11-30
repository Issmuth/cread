import { forgetRegisteredPushForTesting, pushTargetOf, registerPush, unregisterPush } from './push';

function backend() {
  const calls: [string, unknown[]][] = [];
  return { calls, extension: async (_repo: 'push', method: string, args: unknown[]) => void calls.push([method, args]) };
}

describe('Push (task 16.4, backend decision I67)', () => {
  beforeEach(forgetRegisteredPushForTesting);

  it('opens only a screen the app has, with its string params', () => {
    expect(pushTargetOf({ screen: 'swapchat', params: { swap: 's1', meet: '1' } })).toEqual({ screen: 'swapchat', params: { swap: 's1', meet: '1' } });
    expect(pushTargetOf({ screen: 'inbox', params: { empty: '', n: 3 } })).toEqual({ screen: 'inbox', params: {} });
    expect(pushTargetOf({ screen: 'nowhere', params: {} })).toBeNull();
    expect(pushTargetOf(null)).toBeNull();
    expect(pushTargetOf({})).toBeNull();
  });

  it('registers an allowed token once, and removes it on log-out', async () => {
    const b = backend();
    const token = async () => 'ExponentPushToken[abc]';
    expect(await registerPush(b, token)).toBe(true);
    expect(await registerPush(b, token)).toBe(false);
    await unregisterPush(b, token);
    expect(b.calls).toEqual([
      ['register', ['ExponentPushToken[abc]', expect.stringMatching(/^(android|ios)$/)]],
      ['unregister', ['ExponentPushToken[abc]']],
    ]);
  });

  it('registers nothing without permission or a token', async () => {
    const b = backend();
    expect(await registerPush(b, async () => null)).toBe(false);
    await unregisterPush(b, async () => null);
    expect(b.calls).toEqual([]);
  });

  it('lets a failed removal go, so log-out still happens', async () => {
    await expect(unregisterPush({ extension: async () => Promise.reject(new Error('offline')) }, async () => 'ExponentPushToken[x]')).resolves.toBeUndefined();
  });
});
