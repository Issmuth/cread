/**
 * The Today group's screens on Seed_Data at the Demo_Date (Requirements 27 to 30): what each shows,
 * where its controls go and what its Done_Controls change. The route tree mirrors `src/app/` with
 * stand-ins for the screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { InboxScreen } from '@/screens/inbox/InboxScreen';
import { LapsedScreen } from '@/screens/lapsed/LapsedScreen';
import { QuestsScreen } from '@/screens/quests/QuestsScreen';
import { StreakScreen } from '@/screens/streak/StreakScreen';

import { TodayScreen } from './TodayScreen';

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
  today: TodayScreen,
  streak: StreakScreen,
  lapsed: LapsedScreen,
  quests: QuestsScreen,
  inbox: InboxScreen,
  profile: leaf('profile'),
  reader: leaf('reader'),
  race: leaf('race'),
  club: leaf('club'),
  readalong: leaf('readalong'),
  library: leaf('library'),
  book: leaf('book'),
  friend: leaf('friend'),
  seals: leaf('seals'),
  checkpoint: leaf('checkpoint'),
  swapoffer: leaf('swapoffer'),
  exchange: leaf('exchange'),
  league: leaf('league'),
};

const ALL = { includeHiddenElements: true } as const;

async function settle(times = 3) {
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

describe('Today_Screen (27)', () => {
  it('shows the top bar, the current book and the day so far', async () => {
    await open('/today');
    expect(await screen.findByText('Leaderboard', ALL)).toBeTruthy();
    expect(screen.getByText('7th of 30 this week', ALL)).toBeTruthy();
    expect(screen.getByLabelText('Inbox, 3 new')).toBeTruthy();
    expect(screen.getByLabelText(/^14 day streak\. /)).toBeTruthy();
    expect(screen.getByText('Crime and Punishment', ALL)).toBeTruthy();
    expect(screen.getByText('Page 112 of 430 · 9 min to checkpoint', ALL)).toBeTruthy();
    expect(screen.getByText('8/10', ALL)).toBeTruthy();
    expect(screen.getByText('2 pages left today', ALL)).toBeTruthy();
    expect(screen.getByText('They keep your 14-day streak going.', ALL)).toBeTruthy();
    expect(screen.getByText('Read the next 2 pages', ALL)).toBeTruthy();
  });

  it('shows the race, the friends feed, the read-along and the shelf', async () => {
    await open('/today');
    expect(await screen.findByText('See all four readers', ALL)).toBeTruthy();
    expect(screen.getByText(/Irisftw is 46 pages ahead/, ALL)).toBeTruthy();
    expect(screen.getByText('34 pages today · 2 h ago', ALL)).toBeTruthy();
    // the joined read-along under way: today's chapter of The Mummy
    expect(screen.getByText("Read-along · today's entry", ALL)).toBeTruthy();
    expect(screen.getByText('An Accusation', ALL)).toBeTruthy();
    expect(screen.getByText('Chapter XV · 19 min', ALL)).toBeTruthy();
    expect(screen.getByText('4 open · 5 finished', ALL)).toBeTruthy();
  });

  it('meets the goal once enough pages are read', async () => {
    useOnboardingStore.getState().update({ dailyGoal: 5 });
    await open('/today');
    expect(await screen.findByText("Today's goal is met", ALL)).toBeTruthy();
    expect(screen.getByText('Keep reading', ALL)).toBeTruthy();
  });

  it('offers Up next and an unread featured book, never a finished one, once nothing is open (user, 4 Dec)', async () => {
    const library = await repos.shelf.getLibrary('day');
    for (const id of library.reading) await repos.shelf.markFinished(id);
    const after = await repos.shelf.getLibrary('day');
    const finished = new Set(after.finished.map((f) => f.bookId));
    await open('/today');
    expect(await screen.findByTestId('today-pick', ALL)).toBeTruthy();
    const rows = screen.getAllByTestId(/^today-pick-(?!inset$)/, ALL).map((r) => String(r.props.testID).slice('today-pick-'.length));
    expect(rows.filter((id) => finished.has(id))).toEqual([]);
    expect(rows.slice(0, 3)).toEqual(after.upNext.filter((id) => !finished.has(id)).slice(0, 3));
    expect(rows).toHaveLength(4);
    expect(after.upNext).not.toContain(rows[3]);
    expect(screen.getAllByText(/ · Up next$/, ALL)).toHaveLength(3);
    expect(screen.getAllByText(/ · Featured$/, ALL)).toHaveLength(1);
  });

  it('opens the reader at the current book', async () => {
    const view = await open('/today');
    await fireEvent.press(await screen.findByText('Read the next 2 pages', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime');
  });
});

describe('Streak_Screen (28.9, 28.10, 28.17)', () => {
  it('shows the candle, the month and the four rows', async () => {
    await open('/streak');
    expect(await screen.findByText('14 days', ALL)).toBeTruthy();
    expect(screen.getByText("Tonight's candle goes out at midnight. 2 pages relight it.", ALL)).toBeTruthy();
    expect(screen.getByText('April', ALL)).toBeTruthy();
    expect(screen.getByText('11 days read · 1 freeze', ALL)).toBeTruthy();
    expect(screen.getByText('2 freezes in store', ALL)).toBeTruthy();
    expect(screen.getByText('9 days with PixelPioneer', ALL)).toBeTruthy();
    expect(screen.getByText('Next wax seal at 30 days', ALL)).toBeTruthy();
    expect(screen.getByText('16 days to go', ALL)).toBeTruthy();
  });

  it('holds at most 2 freezes: a full store cannot buy (UI review)', async () => {
    await open('/streak');
    expect(await screen.findByText('Store full', ALL)).toBeTruthy();
    expect(screen.getByText('2 freezes in store', ALL)).toBeTruthy();
    expect((await repos.streak.getStreak()).freezes).toBe(2);
  });
});

describe('Lapsed_Screen (28.11 to 28.16)', () => {
  it('previews the morning after with nothing to spend', async () => {
    await open('/lapsed');
    expect(await screen.findByText('Your candle went out', ALL)).toBeTruthy();
    expect(screen.getByText('Days, your longest yet', ALL)).toBeTruthy();
    expect(screen.getByText('14', ALL)).toBeTruthy();
    expect(screen.getByLabelText('Spend a freeze').props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('Quests_Screen (29)', () => {
  it('shows the day, the hunt and the month seal', async () => {
    await open('/quests');
    expect(await screen.findByText('14 h left', ALL)).toBeTruthy();
    expect(screen.getByText('2 of 5 lines found', ALL)).toBeTruthy();
    expect(screen.getByText('April seal', ALL)).toBeTruthy();
    expect(screen.getByText('17 days left', ALL)).toBeTruthy();
    expect(screen.getByText('212/300', ALL)).toBeTruthy();
  });

  it('opens the book to hunt', async () => {
    const view = await open('/quests');
    await fireEvent.press(await screen.findByText('Open the book to hunt', ALL));
    await settle();
    expect(view.getPathnameWithParams()).toBe('/reader?book=crime&hunt=1');
  });
});

describe('Inbox_Screen (30)', () => {
  it('lists the seeded items newest first; a row stays unread until tapped or used', async () => {
    await open('/inbox');
    expect(await screen.findByText('Answer it', ALL)).toBeTruthy();
    expect(screen.getByText('10 min ago', ALL)).toBeTruthy();
    expect(screen.getByText('4 weeks, even start · 3 h ago', ALL)).toBeTruthy();
    expect(screen.getByText('Your request place is free again · yesterday', ALL)).toBeTruthy();
    expect(screen.getByLabelText('Open the leaderboard')).toBeTruthy();
    await settle();
    // Opening the Inbox reads nothing; the three unread rows carry their dot (UI review).
    expect(await repos.inbox.unreadCount()).toBe(3);
    expect(screen.getAllByTestId(/^inbox-.*-unread$/, ALL)).toHaveLength(3);
    await fireEvent.press(screen.getByText('Answer it', ALL));
    await settle();
    expect(await repos.inbox.unreadCount()).toBe(2);
  });

  it('joins a race in place', async () => {
    await open('/inbox');
    await fireEvent.press(await screen.findByText('Join', ALL));
    await settle();
    expect(screen.getByText('You are in', ALL)).toBeTruthy();
  });
});
