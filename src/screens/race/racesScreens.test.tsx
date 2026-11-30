/**
 * The race screens on Seed_Data (Requirements 47 to 49): the Races_Screen's wells, waiting rows,
 * checkpoint panel, finished races and league block; the New_Race_Screen's form and send; the
 * Race_End_Screen's rematch; and the Leaderboard. The route tree mirrors
 * `src/app/` with stand-ins for the screens these open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { LeagueScreen } from '@/screens/league/LeagueScreen';
import { NewRaceScreen } from '@/screens/newrace/NewRaceScreen';
import { RacesScreen } from '@/screens/race/RacesScreen';
import { RaceEndScreen } from '@/screens/raceend/RaceEndScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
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
  race: RacesScreen,
  newrace: NewRaceScreen,
  raceend: RaceEndScreen,
  league: LeagueScreen,
  write: leaf('write'),
  library: leaf('library'),
  today: leaf('today'),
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

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID, ALL));
  await settle();
}

beforeEach(async () => {
  client = testQueryClient();
  repos = await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Races_Screen (47)', () => {
  it('shows the running race, the checkpoint panel and finished races, with the Leaderboard a tab away', async () => {
    await open('/race');
    expect(await screen.findByText('Crime and Punishment', ALL)).toBeTruthy();
    expect(
      screen.getByText('Every page counts for your goal and streak. In the race, pages past a checkpoint count once you answer it.', ALL),
    ).toBeTruthy();
    // the seed's waiting race was started by Irisftw, not the User: no waiting row (47.2)
    expect(screen.queryByTestId('race-waiting', ALL)).toBeNull();
    expect(screen.getByTestId('race-setcp', ALL)).toBeTruthy();
    expect(screen.getByTestId('race-finished', ALL)).toBeTruthy();
    // the league is not on the Races tab: it is the Leaderboard tab (UI review)
    expect(screen.queryByTestId('league-board', ALL)).toBeNull();
    await fireEvent.press(screen.getByText('Leaderboard', ALL));
    expect(await screen.findByTestId('league-board', ALL)).toBeTruthy();
    expect(screen.queryByTestId('race-start', ALL)).toBeNull();
  });

  it('opens the New_Race_Screen from "Start a race"', async () => {
    const view = await open('/race');
    await press('race-start');
    expect(view.getPathname()).toBe('/newrace');
  });
});

describe('New_Race_Screen (48)', () => {
  it('shows the book, the lengths with pages a day, and asks for a reader first', async () => {
    await open('/newrace?book=pride');
    expect(await screen.findByText('Pride and Prejudice', ALL)).toBeTruthy();
    expect(screen.getByText('476 pages · 24 checkpoints', ALL)).toBeTruthy();
    expect(screen.getByText('34 pages a day', ALL)).toBeTruthy();
    expect(screen.getByText('17 pages a day', ALL)).toBeTruthy();
    expect(screen.getByText('First to the last page', ALL)).toBeTruthy();
    expect(screen.getByText('Pick a reader first', ALL)).toBeTruthy();
  });

  it('counts the chosen readers on the send button and stays put with none', async () => {
    const view = await open('/newrace?book=pride');
    await press('newrace-send');
    expect(view.getPathname()).toBe('/newrace');
    const chips = screen.getAllByTestId(/^newrace-reader-/, ALL);
    await fireEvent.press(chips[0]);
    await settle();
    expect(screen.getByText('Send 1 invitation', ALL)).toBeTruthy();
    await fireEvent.press(chips[1]);
    await settle();
    expect(screen.getByText('Send 2 invitations', ALL)).toBeTruthy();
  });

  it('chooses the readers it was opened with, creates the race and opens Races on its waiting row', async () => {
    const friends = await repos.friend.list();
    const ids = friends.slice(0, 2).map((f) => f.reader.id);
    const before = (await repos.race.list()).length;
    const view = await open(`/newrace?book=pride&readers=${ids.join(',')}`);
    expect(await screen.findByText('Send 2 invitations', ALL)).toBeTruthy();
    await press('newrace-send');
    await settle();
    expect(view.getPathname()).toBe('/race');
    expect((await repos.race.list()).length).toBe(before + 1);
    expect(await screen.findByTestId('race-waiting', ALL)).toBeTruthy();
  });
});

describe('Race_End_Screen and League_Screen (49)', () => {
  it('rematches with the same book and readers', async () => {
    const view = await open('/raceend?race=race-timemachine');
    expect(await screen.findByText('The Time Machine', ALL)).toBeTruthy();
    await press('raceend-rematch');
    await settle();
    expect(view.getPathname()).toBe('/newrace');
    expect(view.getSearchParams().book).toBe('timemachine');
    expect(screen.getByText('Send 3 invitations', ALL)).toBeTruthy();
  });

  it('opens Compete on the Leaderboard: the lead, the crown, the gaps and the count, with no tiers', async () => {
    await open('/league');
    expect(
      await screen.findByText(
        'Every reader, ranked by XP earned this week. It ends Monday at 09:00. Every page you read and every checkpoint you pass earn XP.',
        ALL,
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('league-crown', ALL)).toBeTruthy();
    expect(screen.getAllByTestId('league-gap', ALL).length).toBeGreaterThan(0);
    expect(screen.getByText('30 readers ranked this week', ALL)).toBeTruthy();
    expect(screen.queryByText(/League|move up|drop to/, ALL)).toBeNull();
  });
});
