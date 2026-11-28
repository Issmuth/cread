import { useSessionStore } from '@/state/session';

import { redeemInviteLink, signInWithLinkCode } from './deepLinks';

const mockHttp = {
  exchangeSignInCode: jest.fn(async (code: string) => {
    if (code === 'expired') throw new Error('expired');
  }),
  redeemInvite: jest.fn(async () => ({ friend: 'r-2' })),
};
let mockBackend: typeof mockHttp | null = mockHttp;

jest.mock('@/data/registry', () => ({
  appHttpClient: () => mockBackend,
  initRepositories: async () => undefined,
  getRepositories: () => ({ auth: { accountEmail: async () => ({ email: 'ada@example.com', confirmed: true }) } }),
}));

describe('Deep links (mockBackend decisions I18, I56)', () => {
  beforeEach(() => {
    mockBackend = mockHttp;
    jest.clearAllMocks();
    useSessionStore.setState({ signedIn: false, onboardingDone: false, email: null });
  });

  it('signs in with an emailed link’s code, past onboarding', async () => {
    expect(await signInWithLinkCode('code-1')).toBe(true);
    expect(mockHttp.exchangeSignInCode).toHaveBeenCalledWith('code-1');
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, onboardingDone: true, email: 'ada@example.com' });
  });

  it('leaves the reader signed out for an expired link, an empty code, or the Mock_Backend', async () => {
    expect(await signInWithLinkCode('expired')).toBe(false);
    expect(await signInWithLinkCode('')).toBe(false);
    mockBackend = null;
    expect(await signInWithLinkCode('code-1')).toBe(false);
    expect(useSessionStore.getState().signedIn).toBe(false);
  });

  it('redeems an invite only when signed in', async () => {
    expect(await redeemInviteLink('inv')).toBe(false);
    useSessionStore.setState({ signedIn: true });
    expect(await redeemInviteLink('inv')).toBe(true);
    expect(mockHttp.redeemInvite).toHaveBeenCalledWith('inv');
  });
});
