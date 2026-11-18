/**
 * The onboarding setup screens and Edit_Mode on Seed_Data (Requirements 22 to 26): the reader card's
 * name hints and save, the goal and comfort answers, the room and reminder steps, the first book, and
 * the same screens opened from Settings. The route tree mirrors `src/app/` with the real screens and
 * stand-ins for the screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { CardScreen } from '@/screens/card/CardScreen';
import { ComfortScreen } from '@/screens/comfort/ComfortScreen';
import { FirstBookScreen } from '@/screens/firstbook/FirstBookScreen';
import { GoalScreen } from '@/screens/goal/GoalScreen';
import { ReminderScreen } from '@/screens/reminder/ReminderScreen';
import { RoomScreen } from '@/screens/room/RoomScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useAidsStore } from '@/state/aids';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(60_000);

let client = testQueryClient();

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
  card: CardScreen,
  goal: GoalScreen,
  comfort: ComfortScreen,
  room: RoomScreen,
  reminder: ReminderScreen,
  firstbook: FirstBookScreen,
  settings: leaf('settings'),
  signup: leaf('signup'),
  reader: leaf('reader'),
  library: leaf('library'),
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

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID, ALL));
  await settle();
}

async function pressText(text: string) {
  await fireEvent.press(screen.getByText(text, ALL));
  await settle();
}

beforeEach(async () => {
  client = testQueryClient();
  await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useSessionStore.getState().reset();
  useOnboardingStore.getState().reset();
  useAidsStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Card_Screen (22)', () => {
  it('opens on the saved reader name with the free hint, and stamps the card', async () => {
    const view = await open('/card');
    expect(screen.getByText('Make your reader card', ALL)).toBeTruthy();
    expect(await screen.findByText('This name is free.', ALL)).toBeTruthy();
    await press('card-save');
    await settle(5);
    expect(useOnboardingStore.getState().readerName).toBe('corvid_reads');
    expect(view.getPathname()).toBe('/goal');
  });

  it('asks for 3 letters, then names a taken name, with the button unavailable', async () => {
    await open('/card');
    await fireEvent.changeText(screen.getByTestId('card-name-input', ALL), 'ab');
    await settle();
    expect(screen.getByText('At least 3 letters.', ALL)).toBeTruthy();
    expect(screen.getByText('ab', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('card-name-input', ALL), '  ');
    await settle();
    expect(screen.getByText('your_name', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('card-name-input', ALL), ' Irisftw ');
    await settle(5);
    expect(screen.getByText('Another reader has this name.', ALL)).toBeTruthy();
    expect(screen.getByTestId('card-save', ALL).props.accessibilityState?.disabled).toBe(true);
  });

  it('chooses a face colour as the only pressed one', async () => {
    await open('/card');
    await press('face-moss');
    expect(screen.getByTestId('face-moss', ALL).props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId('face-coal', ALL).props.accessibilityState).toEqual({ selected: false });
  });
});

describe('Goal_Screen and Comfort_Screen (23)', () => {
  it('selects 10 pages with its hint, saves the goal and opens Comfort', async () => {
    const view = await open('/goal');
    expect(screen.getByText('A 300-page classic takes 30 days at this pace.', ALL)).toBeTruthy();
    await pressText('40 pages');
    expect(screen.getByText('A 300-page classic takes 8 days at this pace.', ALL)).toBeTruthy();
    await press('goal-save');
    expect(useOnboardingStore.getState().dailyGoal).toBe(40);
    expect(view.getPathname()).toBe('/comfort');
  });

  it('sets the reading aids from the chosen comfort and opens Room', async () => {
    const view = await open('/comfort');
    await pressText('Guided');
    await press('comfort-save');
    const aids = useAidsStore.getState();
    expect(aids.typeface).toBe('lexend');
    expect(aids.spacing).toBe('wide');
    expect(aids.lineFocus).toBe(true);
    expect(aids.readAloud).toBe(true);
    expect(useOnboardingStore.getState().comfort).toBe('guided');
    expect(view.getPathname()).toBe('/room');
  });
});

describe('Room_Screen and Reminder_Screen (24)', () => {
  it('keeps the room without changing the theme and opens Reminder', async () => {
    const view = await open('/room');
    expect(screen.getByText('By day', ALL)).toBeTruthy();
    expect(screen.getByText('After dark', ALL)).toBeTruthy();
    await press('room-keep');
    expect(useThemeStore.getState().name).toBe('day');
    expect(view.getPathname()).toBe('/reminder');
  });

  it('previews the chosen time and saves the reminder off on Skip', async () => {
    const view = await open('/reminder');
    expect(screen.getByText('Cread · 21:00', ALL)).toBeTruthy();
    await pressText('Morning');
    expect(screen.getByText('Cread · 07:30', ALL)).toBeTruthy();
    await press('reminder-off');
    expect(useOnboardingStore.getState().reminder).toEqual({ on: false, time: null });
    expect(view.getPathname()).toBe('/firstbook');
  });
});

describe('First_Book_Screen (25)', () => {
  it('starts the selected book and finishes onboarding', async () => {
    const view = await open('/firstbook');
    expect(screen.getByText('The Happy Prince and Other Tales', ALL)).toBeTruthy();
    await press('firstbook-start');
    await settle(5);
    expect(useSessionStore.getState().onboardingDone).toBe(true);
    expect(useOnboardingStore.getState().firstBook).not.toBeNull();
    expect(view.getPathname()).toBe('/reader');
  });

  it('browses the library with no first book', async () => {
    const view = await open('/firstbook');
    await press('firstbook-browse');
    expect(useSessionStore.getState().onboardingDone).toBe(true);
    expect(useOnboardingStore.getState().firstBook).toBeNull();
    expect(view.getPathname()).toBe('/library');
  });
});

describe('Edit_Mode (26)', () => {
  it('shows the edit wording and returns to Settings after a save', async () => {
    const view = await open('/goal?edit=1');
    expect(screen.getByText('Save the goal', ALL)).toBeTruthy();
    await pressText('20 pages');
    await press('goal-save');
    expect(useOnboardingStore.getState().dailyGoal).toBe(20);
    expect(view.getPathname()).toBe('/settings');
  });

  it('turns the reminder off from Settings', async () => {
    const view = await open('/reminder?edit=1');
    expect(screen.getByText('Save the reminder', ALL)).toBeTruthy();
    await pressText('Turn the reminder off');
    expect(useOnboardingStore.getState().reminder).toEqual({ on: false, time: null });
    expect(view.getPathname()).toBe('/settings');
  });

  it('heads the card "Your reader card" with "Save my card"', async () => {
    await open('/card?edit=1');
    expect(screen.getByText('Your reader card', ALL)).toBeTruthy();
    expect(screen.getByText('Save my card', ALL)).toBeTruthy();
  });
});
