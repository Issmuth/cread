import { act, renderHook } from '@testing-library/react-native';

import { SignInCancelled } from '@/device/googleSignIn';
import { RepoError } from '@/data/repositories/errors';

import { useSessionSubmit } from './useSessionSubmit';

const settle = () => act(async () => await new Promise((r) => setTimeout(r, 0)));

describe('useSessionSubmit (device review)', () => {
  it('shows no failure when the reader closes Google’s account chooser, and one for a real failure', async () => {
    const next = jest.fn();
    const { result } = await renderHook(() => useSessionSubmit<'google'>(() => 'That did not go through.'));
    await act(async () => result.current.submit('google', () => Promise.reject(new SignInCancelled()), next));
    await settle();
    expect(result.current.failure).toBeNull();
    expect(next).not.toHaveBeenCalled();
    await act(async () => result.current.submit('google', () => Promise.reject(new RepoError('unavailable', 'down')), next));
    await settle();
    expect(result.current.failure).toEqual({ where: 'google', code: 'unavailable' });
  });
});
