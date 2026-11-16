/**
 * A Tab_Bar press opens the pressed tab's root screen, also from a screen of the current tab that
 * is not its root (16.7). The route tree mirrors `src/app/` with stand-in screens.
 */
import { router, Stack, useIsFocused } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';

import type { TabId } from '@/components/frame/TabBar';

import { useTabSelect } from './useTabSelect';

/** A screen of `tab` with one press target per tab, drawn only while the screen is focused. */
function TabScreen({ name }: { name: string; tab: TabId }) {
  const select = useTabSelect();
  const focused = useIsFocused();
  if (!focused) return null;
  return (
    <>
      <Text>{name}</Text>
      {(['today', 'library', 'races', 'club'] as const).map((target) => (
        <Pressable key={target} testID={`tab-${target}`} onPress={() => select(target)} />
      ))}
    </>
  );
}

const screenOf = (name: string, tab: TabId) =>
  function Screen() {
    return <TabScreen name={name} tab={tab} />;
  };

const stack = () => <Stack screenOptions={{ headerShown: false }} />;

const tree = {
  _layout: stack,
  '(tabs)/_layout': () => (
    <Tabs backBehavior="history" tabBar={() => null} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="(library)" />
      <Tabs.Screen name="(races)" />
      <Tabs.Screen name="(club)" />
    </Tabs>
  ),
  '(tabs)/(today)/_layout': stack,
  '(tabs)/(today)/today': screenOf('today', 'today'),
  '(tabs)/(library)/_layout': stack,
  '(tabs)/(library)/library': screenOf('library', 'library'),
  '(tabs)/(library)/book': screenOf('book', 'library'),
  '(tabs)/(races)/_layout': stack,
  '(tabs)/(races)/race': screenOf('race', 'races'),
  '(tabs)/(club)/_layout': stack,
  '(tabs)/(club)/club': screenOf('club', 'club'),
  '(tabs)/(club)/friend': screenOf('friend', 'club'),
};

async function press(tab: TabId) {
  const button = screen.getByTestId(`tab-${tab}`, { includeHiddenElements: true });
  await act(async () => {
    fireEvent.press(button);
  });
}

describe('useTabSelect', () => {
  it('opens another tab at its root', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await press('races');
    expect(view.getPathname()).toBe('/race');
    await press('club');
    expect(view.getPathname()).toBe('/club');
  });

  it('opens the current tab root from a screen above it', async () => {
    const view = await renderRouter(tree, { initialUrl: '/library' });
    await act(async () => router.push('/book'));
    expect(view.getPathname()).toBe('/book');
    await press('library');
    expect(view.getPathname()).toBe('/library');
  });

  it('returns to a tab root already in the history, removing every entry after it (16.14)', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await press('library');
    await act(async () => router.push('/book'));
    await press('races');
    expect(view.getPathname()).toBe('/race');
    await press('library');
    expect(view.getPathname()).toBe('/library');
    await act(async () => router.back());
    expect(view.getPathname()).toBe('/today');
  });

  it('opens the current tab root from a screen entered without it', async () => {
    const view = await renderRouter(tree, { initialUrl: '/today' });
    await act(async () => router.push('/friend'));
    expect(view.getPathname()).toBe('/friend');
    await press('club');
    expect(view.getPathname()).toBe('/club');
  });
});
