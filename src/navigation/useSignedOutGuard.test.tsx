import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';

import { useSignedOutGuard } from './useSignedOutGuard';

let client = new QueryClient();

function Guarded() {
  useSignedOutGuard();
  return <Stack screenOptions={{ headerShown: false }} />;
}

function Layout() {
  return (
    <QueryClientProvider client={client}>
      <Guarded />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  client = new QueryClient();
});

const leaf = (name: string) =>
  function Leaf() {
    return <Text>{name}</Text>;
  };

describe('useSignedOutGuard (found on a device)', () => {
  it("opens Welcome with the history cleared and forgets the account's data and goal", async () => {
    jest.useFakeTimers();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: true });
    useOnboardingStore.getState().update({ dailyGoal: 40 });
    client.setQueryData(['profile', 'card'], { name: 'someone' });
    const view = await renderRouter({ _layout: Layout, today: leaf('today'), book: leaf('book'), welcome: leaf('welcome') }, { initialUrl: '/today' });
    expect(view.getPathname()).toBe('/today');
    // a 401: the Client_Adapter clears the token and the store's signedIn
    await act(async () => {
      useSessionStore.setState({ signedIn: false });
    });
    expect(view.getPathname()).toBe('/welcome');
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });
    expect(client.getQueryData(['profile', 'card'])).toBeUndefined();
    expect(useOnboardingStore.getState().dailyGoal).toBe(10);
    jest.useRealTimers();
  });

  it('leaves a signed-out reader where they are', async () => {
    useSessionStore.getState().update({ signedIn: false });
    const view = await renderRouter({ _layout: Layout, welcome: leaf('welcome'), login: leaf('login') }, { initialUrl: '/login' });
    await act(async () => {
      useSessionStore.setState({ signedIn: false });
    });
    expect(view.getPathname()).toBe('/login');
  });
});
