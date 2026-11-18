/**
 * The Screen_Gallery (Requirement 84): its table of the 52 screens in the Prototype's groups, the
 * params and steps that give each screen the Prototype's state, the Mock_Backend switches, and the
 * gallery opening a screen in the theme picked.
 */
// The screen loads first, so it takes jest.setup.ts's Reanimated stand-in.
import GalleryScreen from '@/gallery/GalleryScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { DEMO_NOW } from '../../jest/demoDate';
import { createMemoryKeyValueStore } from '@/data/keyValueStore';
import { createPinnedClock } from '@/data/mock/clock';
import { createMockBackend } from '@/data/mock/createMockBackend';
import { TEST_LATENCY } from '@/data/mock/latency';
import { REQUEST_PIXEL_DRACULA } from '@/data/mock/seed/ids';
import type { Repositories } from '@/data/repositories';
import { SCREEN_IDS } from '@/navigation';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { GALLERY_SECTIONS, galleryParams } from './galleryEntries';

jest.setTimeout(90_000);

describe('the gallery table (84.1, 84.2)', () => {
  it('lists the 52 screens once each, in order, in the eight Prototype groups', () => {
    expect(GALLERY_SECTIONS.map((g) => g.group)).toEqual(['start', 'today', 'library', 'reading', 'races', 'club', 'exchange', 'you']);
    expect(GALLERY_SECTIONS.flatMap((g) => g.screens)).toEqual(SCREEN_IDS);
    expect(GALLERY_SECTIONS.map((g) => g.screens.length)).toEqual([9, 5, 4, 10, 4, 7, 7, 6]);
  });

  it('agrees the Prototype\'s Swap once for the slip and the chat', async () => {
    const repos = await installTestRepositories();
    const done = await galleryParams('swapdone', repos);
    const chat = await galleryParams('swapchat', repos);
    expect(done?.swap).toBeDefined();
    expect(chat).toEqual(done);
    // the slip of index.html:1387: Dracula for The Wind in the Willows
    const view = await repos.swap.get(done?.swap ?? '');
    expect(view.received.title).toBe('The Wind in the Willows');
    expect((await repos.exchange.incoming()).some((r) => r.request.id === REQUEST_PIXEL_DRACULA)).toBe(false);
    expect(await galleryParams('friend', repos)).toEqual({ who: 'iris' });
    expect(await galleryParams('today', repos)).toBeUndefined();
  });
});

describe('the Mock_Backend switches (84.3)', () => {
  const make = (yearOn = false) =>
    createMockBackend({ kv: createMemoryKeyValueStore(), clock: createPinnedClock(DEMO_NOW), latency: TEST_LATENCY, yearOn });

  it('fails every call at a failure share of 1 and none at 0', async () => {
    const backend = await make();
    backend.dev.setFailureShare(1);
    await expect(backend.repositories.seal.list()).rejects.toMatchObject({ code: 'unavailable' });
    backend.dev.setFailureShare(0);
    await expect(backend.repositories.seal.list()).resolves.toHaveLength(24);
    expect(() => backend.dev.setFailureShare(2)).toThrow();
  });

  it('seeds the year-on Finished shelf and resets to Seed_Data', async () => {
    const yearOn = await make(true);
    expect((await yearOn.repositories.shelf.getLibrary('day')).finished).toHaveLength(36);
    const plain = await make();
    const before = (await plain.repositories.place.saved()).length;
    await plain.repositories.place.remove('The library steps');
    await plain.dev.reset();
    expect(await plain.repositories.place.saved()).toHaveLength(before);
  });
});

describe('Screen_Gallery screen (84.2)', () => {
  let client = testQueryClient();
  let repos: Repositories;

  function RootLayout() {
    return (
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </QueryClientProvider>
    );
  }
  const leaf = (name: string) =>
    function Leaf() {
      return <Text>{name}</Text>;
    };
  const tree = { _layout: RootLayout, 'dev/gallery': GalleryScreen, friend: leaf('friend'), swapdone: leaf('swapdone') };
  const ALL = { includeHiddenElements: true } as const;

  async function settle(times = 4) {
    for (let i = 0; i < times; i++) {
      await act(async () => {
        await jest.advanceTimersByTimeAsync(50);
      });
    }
  }

  beforeEach(async () => {
    client = testQueryClient();
    repos = await installTestRepositories();
    useThemeStore.getState().reset();
    useAccessStore.getState().update({ reduceMotion: true });
  });

  it('lists every screen by number and name and opens one in the theme picked', async () => {
    const view = await renderRouter(tree, { initialUrl: '/dev/gallery' });
    await settle();
    expect(screen.getAllByTestId(/^gallery-open-/, ALL)).toHaveLength(52);
    expect(screen.getByText('39 · Friend profile', ALL)).toBeTruthy();
    expect(screen.getByText('Getting started', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Spooky', ALL));
    await fireEvent.press(screen.getByTestId('gallery-open-friend', ALL));
    await settle();
    expect(view.getPathname()).toBe('/friend');
    expect(view.getSearchParams()).toEqual({ who: 'iris' });
    expect(useThemeStore.getState().name).toBe('spooky');
  });

  it('opens the slip on the Swap it agrees', async () => {
    const view = await renderRouter(tree, { initialUrl: '/dev/gallery' });
    await settle();
    await fireEvent.press(screen.getByTestId('gallery-open-swapdone', ALL));
    await settle();
    const [swap] = await repos.swap.list();
    expect(view.getPathname()).toBe('/swapdone');
    expect(view.getSearchParams()).toEqual({ swap: swap.swap.id });
  });
});
