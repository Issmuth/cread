/**
 * Opening screens through the Navigation_History (16.14, 17.9), history clears (16.12), Back
 * fallbacks (16.9, 16.13), the launch redirect (16.11) and the Lapsed_Screen launch check (28.15).
 * The route tree mirrors `src/app/` with stand-in screens.
 */
import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { act, renderRouter, waitFor } from 'expo-router/testing-library';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { DEMO_NOW } from '../../jest/demoDate';

import { createMemoryKeyValueStore } from '@/data/keyValueStore';
import { createPinnedClock } from '@/data/mock/clock';
import { createMockBackend } from '@/data/mock/createMockBackend';
import { TEST_LATENCY } from '@/data/mock/latency';
import { rng } from '@/engines/rng';
import { keys } from '@/query/keys';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { LaunchScreen } from '@/screens/launch/LaunchScreen';
import { useSessionStore } from '@/state/session';
import { useUiStore } from '@/state/ui';

import { screenOfRouteName } from './history';
import { goBackFrom, openScreen, openWithClearedHistory, useRootNavigation, type RootNavigation } from './navigator';
import { useLapsedLaunchCheck } from './useLapsedLaunchCheck';

/** The mounted root navigation, recorded by the test root layout. */
const mounted: { root: RootNavigation | null } = { root: null };
let client = testQueryClient();

function rootNav(): RootNavigation {
  if (mounted.root === null) throw new Error('The test root layout has not mounted');
  return mounted.root;
}

function LapsedCheck() {
  useLapsedLaunchCheck(screenOfRouteName(usePathname()));
  return null;
}

function RootLayout() {
  const root = useRootNavigation();
  useEffect(() => {
    mounted.root = root;
  }, [root]);
  return (
    <QueryClientProvider client={client}>
      <Stack screenOptions={{ headerShown: false }} />
      <LapsedCheck />
    </QueryClientProvider>
  );
}

const leaf = (name: string) =>
  function Leaf() {
    return <Text>{name}</Text>;
  };
const stack = () => <Stack screenOptions={{ headerShown: false }} />;

const tree = {
  _layout: RootLayout,
  index: LaunchScreen,
  '(tabs)/_layout': () => (
    <Tabs backBehavior="history" tabBar={() => null} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="(library)" />
    </Tabs>
  ),
  '(tabs)/(today)/_layout': stack,
  '(tabs)/(today)/today': leaf('today'),
  '(tabs)/(library)/_layout': stack,
  '(tabs)/(library)/library': leaf('library'),
  '(tabs)/(library)/book': leaf('book'),
  '(tabs)/(library)/swapdone': leaf('swapdone'),
  '(full)/swapchat': leaf('swapchat'),
  '(full)/reader': leaf('reader'),
  '(full)/menu': leaf('menu'),
  '(full)/lapsed': leaf('lapsed'),
  '(full)/settings': leaf('settings'),
  '(onboarding)/welcome': leaf('welcome'),
  '(onboarding)/login': leaf('login'),
};

async function run(step: () => void) {
  await act(async () => step());
}

beforeEach(() => {
  client = testQueryClient();
  useSessionStore.getState().reset();
  useUiStore.getState().reset();
});

describe('openScreen (16.14, 17.9)', () => {
  it('returns to an earlier entry with the same subject and removes every entry after it', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await run(() => router.push('/library'));
    await run(() => router.push({ pathname: '/swapdone', params: { swap: '7' } }));
    await run(() => router.push({ pathname: '/swapchat', params: { swap: '7' } }));
    await run(() => openScreen(rootNav(), 'swapdone', { swap: '7' }));
    expect(view.getPathnameWithParams()).toBe('/swapdone?swap=7');
    // Its Back control leads where it led before.
    await run(() => router.back());
    expect(view.getPathname()).toBe('/library');
  });

  it('adds a screen with another subject on top', async () => {
    const view = await renderRouter(tree, { initialUrl: '/library' });
    await run(() => openScreen(rootNav(), 'book', { book: 'dracula' }));
    await run(() => openScreen(rootNav(), 'book', { book: 'carmilla' }));
    expect(view.getPathnameWithParams()).toBe('/book?book=carmilla');
    await run(() => router.back());
    expect(view.getPathnameWithParams()).toBe('/book?book=dracula');
  });

  it('adds no second entry for the current screen', async () => {
    const view = await renderRouter(tree, { initialUrl: '/library' });
    await run(() => openScreen(rootNav(), 'book', { book: 'dracula' }));
    await run(() => openScreen(rootNav(), 'book', { book: 'dracula' }));
    await run(() => router.back());
    expect(view.getPathname()).toBe('/library');
  });

  it('moves a Reader_Screen already in the history to the page the control names', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await run(() => openScreen(rootNav(), 'reader', { book: 'dracula', page: '3' }));
    await run(() => openScreen(rootNav(), 'menu'));
    await run(() => openScreen(rootNav(), 'reader', { book: 'dracula', page: '36' }));
    expect(view.getPathname()).toBe('/reader');
    expect(view.getSearchParams()).toEqual({ book: 'dracula', page: '36' });
    await run(() => router.back());
    expect(view.getPathname()).toBe('/today');
  });
});

describe('openWithClearedHistory (16.12)', () => {
  it('leaves no way back to the screens shown before a sign-in', async () => {
    const view = await renderRouter(tree, { initialUrl: '/welcome' });
    await run(() => router.push('/login'));
    await run(() => openWithClearedHistory(rootNav(), 'today'));
    expect(view.getPathname()).toBe('/today');
    expect(router.canGoBack()).toBe(false);
  });

  it('leaves no way back to the screens shown before a sign-out', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await run(() => router.push('/book'));
    await run(() => router.push('/settings'));
    await run(() => openWithClearedHistory(rootNav(), 'welcome'));
    expect(view.getPathname()).toBe('/welcome');
    expect(router.canGoBack()).toBe(false);
  });
});

describe('goBackFrom (16.8, 16.9, 16.13)', () => {
  it('goes to the previous screen when there is one', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await run(() => router.push('/book'));
    let handled = false;
    await run(() => {
      handled = goBackFrom('book');
    });
    expect(handled).toBe(true);
    expect(view.getPathname()).toBe('/today');
  });

  it('opens the Flow_Map Back target without history', async () => {
    const view = await renderRouter(tree, { initialUrl: '/book' });
    await run(() => goBackFrom('book'));
    expect(view.getPathname()).toBe('/library');
  });

  it('opens the Android fallback without history or Back target', async () => {
    const view = await renderRouter(tree, { initialUrl: '/lapsed' });
    await run(() => goBackFrom('lapsed'));
    expect(view.getPathname()).toBe('/today');
  });

  it('leaves the press to the system on Today', async () => {
    await renderRouter(tree, { initialUrl: '/today' });
    expect(goBackFrom('today')).toBe(false);
  });
});

describe('launch (16.11)', () => {
  it('opens Welcome for a session that is not signed in with onboarding finished', async () => {
    useSessionStore.getState().update({ signedIn: true, onboardingDone: false });
    const view = await renderRouter(tree, { initialUrl: '/' });
    await waitFor(() => expect(view.getPathname()).toBe('/welcome'));
    expect(router.canGoBack()).toBe(false);
  });

  it('opens Today for a session signed in with onboarding finished', async () => {
    await installTestRepositories();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: true });
    const view = await renderRouter(tree, { initialUrl: '/' });
    await waitFor(() => expect(view.getPathname()).toBe('/today'));
  });
});

describe('the Lapsed_Screen launch check (28.15)', () => {
  /** The Seed_Data, read the morning after the Demo_Date: 13 April is the Open_Missed_Day. */
  async function dayAfterDemo() {
    const clock = createPinnedClock(DEMO_NOW);
    const backend = await createMockBackend({
      kv: createMemoryKeyValueStore(),
      clock,
      latency: TEST_LATENCY,
      rng: rng(7),
    });
    clock.advance(24 * 3_600_000);
    // with a Freeze in store the missed day is covered by itself (UI review): the screen shows only
    // when none is left
    await backend.store.update((g) => ({ ...g, streak: { ...g.streak, freezes: 0 } }));
    await installTestRepositories(backend.repositories);
  }

  it('opens over Today once per Open_Missed_Day, with back leading to Today', async () => {
    await dayAfterDemo();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: true });
    const view = await renderRouter(tree, { initialUrl: '/' });
    await waitFor(() => expect(view.getPathname()).toBe('/lapsed'));
    expect(useUiStore.getState().lapsedShownFor).toBe('2027-04-13');
    await run(() => router.back());
    expect(view.getPathname()).toBe('/today');
  });

  it('stays on Today at a later launch on the same Open_Missed_Day', async () => {
    await dayAfterDemo();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: true });
    useUiStore.getState().update({ lapsedShownFor: '2027-04-13' });
    const view = await renderRouter(tree, { initialUrl: '/' });
    await waitFor(() => expect(client.getQueryData(keys.streak.info())).toBeDefined());
    await run(() => undefined);
    expect(view.getPathname()).toBe('/today');
  });

  it('does not open while onboarding is unfinished', async () => {
    await dayAfterDemo();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: false });
    const view = await renderRouter(tree, { initialUrl: '/' });
    await waitFor(() => expect(view.getPathname()).toBe('/welcome'));
    await run(() => undefined);
    expect(view.getPathname()).toBe('/welcome');
    expect(useUiStore.getState().lapsedShownFor).toBeNull();
  });
});
