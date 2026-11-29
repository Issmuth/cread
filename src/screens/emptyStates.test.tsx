/**
 * The empty states of a new reader's screens: each list, answered empty by its repository, shows what
 * will arrive there by day and after dark, with the way to make it arrive where the screen has none.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { ExchangeScreen } from '@/screens/exchange/ExchangeScreen';
import { FriendsScreen } from '@/screens/friends/FriendsScreen';
import { InboxScreen } from '@/screens/inbox/InboxScreen';
import { QuestsScreen } from '@/screens/quests/QuestsScreen';
import { RacesScreen } from '@/screens/race/RacesScreen';
import { TodayScreen } from '@/screens/today/TodayScreen';
import { WordsScreen } from '@/screens/words/WordsScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useOnboardingStore } from '@/state/onboarding';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(60_000);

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

const tree = {
  _layout: RootLayout,
  inbox: InboxScreen,
  race: RacesScreen,
  today: TodayScreen,
  friends: FriendsScreen,
  exchange: ExchangeScreen,
  words: WordsScreen,
  quests: QuestsScreen,
  find: leaf('find'),
  library: leaf('library'),
};

const ALL = { includeHiddenElements: true } as const;

async function settle(times = 4) {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(50);
    });
  }
}

async function open(url: string) {
  const view = await renderRouter(tree, { initialUrl: url });
  await settle();
  return view;
}

beforeEach(async () => {
  client = testQueryClient();
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
  useOnboardingStore.getState().reset();
});

describe('Empty states of a new reader', () => {
  it('says what the inbox will hold, by day and after dark', async () => {
    repos.inbox.list = async () => [];
    await open('/inbox');
    expect(await screen.findByText('No letters yet. Nudges, race invites and swap offers arrive here.', ALL)).toBeTruthy();
    useThemeStore.getState().update({ name: 'spooky' });
    await settle();
    expect(screen.getByText('No letters yet. Whatever comes looking for you slips in here.', ALL)).toBeTruthy();
  });

  it('leaves the races tab to its Start a race button, with a line under it', async () => {
    repos.race.list = async () => [];
    await open('/race');
    expect(await screen.findByTestId('races-empty', ALL)).toBeTruthy();
    expect(screen.getByText('No races yet. Race a friend through a book you both read.', ALL)).toBeTruthy();
  });

  it('points the Today feed to readers to follow', async () => {
    repos.feed.list = async () => [];
    const view = await open('/today');
    expect(await screen.findByText('When friends read, finish parts or keep streaks, it shows here.', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('feed-empty-find', ALL));
    await settle();
    expect(view.getPathname()).toBe('/find');
  });

  it('says where friends will be filed', async () => {
    repos.friend.list = async () => [];
    await open('/friends');
    expect(await screen.findByTestId('friends-empty', ALL)).toBeTruthy();
  });

  it('offers clubs when there are no paper shelves to browse', async () => {
    repos.exchange.shelvesToBrowse = async () => [];
    const view = await open('/exchange');
    expect(await screen.findByText('Paper shelves of your friends and club members show here.', ALL)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('exchange-browse-clubs', ALL));
    await settle();
    expect(view.getPathname()).toBe('/find');
  });

  it('teaches how words are saved, in place of an empty review', async () => {
    repos.word.listSaved = async () => [];
    const view = await open('/words');
    expect(await screen.findByTestId('words-empty', ALL)).toBeTruthy();
    expect(screen.queryByTestId('words-saved', ALL)).toBeNull();
    await fireEvent.press(screen.getByTestId('words-empty-library', ALL));
    await settle();
    expect(view.getPathname()).toBe('/library');
  });

  it('says the week’s hunt is still being gathered', async () => {
    const getBoard = repos.quest.getBoard.bind(repos.quest);
    repos.quest.getBoard = async () => ({ ...(await getBoard()), hunt: { lines: [], currentId: '' } });
    await open('/quests');
    expect(await screen.findByText("This week's hunt is still being gathered. Come back soon.", ALL)).toBeTruthy();
    expect(screen.queryByTestId('quests-open-hunt', ALL)).toBeNull();
  });
});
