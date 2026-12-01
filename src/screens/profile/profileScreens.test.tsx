/**
 * The "You" group's screens on Seed_Data (Requirements 61 to 65): the Profile_Screen, the
 * Friends_Screen, the Seals_Screen, the Settings_Screen, the Places_Screen and the Account_Screen with
 * its Delete_Sheet. The route tree mirrors `src/app/` with stand-ins for the screens these open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { AccountScreen } from '@/screens/account/AccountScreen';
import { FriendsScreen } from '@/screens/friends/FriendsScreen';
import { PlacesScreen } from '@/screens/places/PlacesScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { SealsScreen } from '@/screens/seals/SealsScreen';
import { SettingsScreen } from '@/screens/settings/SettingsScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import type { Repositories } from '@/data/repositories';
import { dayAndMonth } from '@/engines/progressViews';
import { useSignedOutGuard } from '@/navigation/useSignedOutGuard';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.setTimeout(90_000);

let client = testQueryClient();
let repos: Repositories;

/** As `LaunchEffects` in the app: a session that ends opens the Welcome_Screen. */
function SignedOutGuard() {
  useSignedOutGuard();
  return null;
}

function RootLayout() {
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <Stack screenOptions={{ headerShown: false }} />
        <SignedOutGuard />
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
  profile: ProfileScreen,
  friends: FriendsScreen,
  seals: SealsScreen,
  settings: SettingsScreen,
  places: PlacesScreen,
  account: AccountScreen,
  today: leaf('today'),
  welcome: leaf('welcome'),
  goal: leaf('goal'),
  reminder: leaf('reminder'),
  card: leaf('card'),
  aids: leaf('aids'),
  words: leaf('words'),
  find: leaf('find'),
  shelf: leaf('shelf'),
  book: leaf('book'),
  friend: leaf('friend'),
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
  useSessionStore.getState().update({ signedIn: true, onboardingDone: true, email: 'corvid@mail.example' });
});

describe('Profile_Screen (61.1 to 61.3)', () => {
  it('shows the card, the stats, eight seals pressed first and the finished shelf', async () => {
    const me = await repos.profile.getMyProfile();
    await open('/profile');
    expect(await screen.findByText(me.card.name, ALL)).toBeTruthy();
    expect(screen.getByText('CREAD LENDING LIBRARY', ALL)).toBeTruthy();
    expect(screen.getByText(`${me.streak}-day streak`, ALL)).toBeTruthy();
    expect(screen.getByLabelText(`${me.pagesRead} Pages read`, ALL)).toBeTruthy();
    expect(screen.getByLabelText(`${me.checkpointsPassedPct}% Checkpoints passed`, ALL)).toBeTruthy();
    expect(screen.getByText(`${me.wordsDueToday} due today`, ALL)).toBeTruthy();
    const seals = screen.getAllByTestId(/^seal-/, ALL);
    expect(seals).toHaveLength(8);
    const pressed = (await repos.seal.list()).filter((s) => s.pressed);
    expect(seals[0].props.testID).toBe(`seal-${pressed[0].id}`);
    const finished = (await repos.shelf.getLibrary('day')).finished.length;
    // "5 books" is a seal's name too, so the plate is found by its test id
    const plate = await screen.findByTestId('profile-plate', ALL);
    expect(within(plate).getByText(finished === 1 ? '1 book' : `${finished} books`, ALL)).toBeTruthy();
  });

  it('opens Friends from the stat', async () => {
    const view = await open('/profile');
    await screen.findByTestId('profile-friends', ALL);
    await press('profile-friends');
    expect(view.getPathname()).toBe('/friends');
  });

  it('opens Settings from the gear', async () => {
    const view = await open('/profile');
    await screen.findByTestId('profile-settings', ALL);
    await press('profile-settings');
    expect(view.getPathname()).toBe('/settings');
  });
});

describe('Friends_Screen (61.4 to 61.6)', () => {
  it('shows the request with its friend in common and adds the friend on Accept', async () => {
    const before = (await repos.friend.list()).length;
    await open('/friends');
    expect(await screen.findByText('Friend of Irisftw · 322 XP', ALL)).toBeTruthy();
    expect(screen.getByText(String(before), ALL)).toBeTruthy();
    await press('friends-accept-fr-clerval');
    await settle();
    // the Done_Control's "Friends", beside the title and the list's heading
    expect(screen.getAllByText('Friends', ALL)).toHaveLength(3);
    expect(await screen.findByTestId('friends-friend-clerval', ALL)).toBeTruthy();
    expect((await repos.friend.list()).length).toBe(before + 1);
    expect(screen.getByTestId('friends-decline-fr-clerval', ALL).props.accessibilityState?.disabled).toBe(true);
  });

  it('says each friend\'s status and book', async () => {
    await open('/friends');
    // the latest book, then how many others are open (UI review)
    expect(await screen.findByText('30-day streak · reading Crime and Punishment and 1 more', ALL)).toBeTruthy();
  });
});

describe('Seals_Screen (62)', () => {
  it('selects the next unpressed Streak seal, then the seal pressed', async () => {
    const seals = await repos.seal.list();
    const first = seals.find((s) => s.family === 'streak' && !s.pressed);
    if (first === undefined) throw new Error('No unpressed streak seal');
    await open('/seals');
    expect(await screen.findByTestId('seals-info', ALL)).toBeTruthy();
    expect(screen.getByTestId('seals-info-n', ALL).props.children).toBe(`${first.progress}/${first.target}`);
    expect(screen.getByTestId(`seals-${first.id}`, ALL).props.accessibilityState?.selected).toBe(true);
    const streakPressed = seals.filter((s) => s.family === 'streak' && s.pressed).length;
    expect(screen.getByText(`${streakPressed} of 4`, ALL)).toBeTruthy();
    expect(screen.getByText('Read on thirty days running. A freeze counts as a day.', ALL)).toBeTruthy();

    const done = seals.find((s) => s.pressed);
    if (done === undefined) throw new Error('No pressed seal');
    await press(`seals-${done.id}`);
    expect(screen.getByTestId('seals-info-n', ALL).props.children).toBe('Pressed');
  });
});

describe('Settings_Screen (63)', () => {
  it('credits what Cread ships, with its version (launch task 3.5)', async () => {
    await open('/settings');
    expect(screen.getByTestId('settings-version', ALL)).toBeTruthy();
    expect(screen.getByText(/Definitions from Wiktionary, under CC BY-SA 4\.0/, ALL)).toBeTruthy();
    expect(screen.getByText(/Books from Project Gutenberg/, ALL)).toBeTruthy();
  });

  it('starts on the defaults and saves a notification toggle', async () => {
    await open('/settings');
    await screen.findByTestId('settings-kudos', ALL);
    expect(screen.getByTestId('settings-kudos', ALL).props.accessibilityState?.checked).toBe(false);
    expect(screen.getByTestId('settings-nudges', ALL).props.accessibilityState?.checked).toBe(true);
    expect(screen.getByTestId('settings-showPaperShelf', ALL).props.accessibilityState?.checked).toBe(true);
    expect(screen.getByText('1 saved', ALL)).toBeTruthy();
    expect(screen.getByText('corvid@mail.example', ALL)).toBeTruthy();
    await press('settings-kudos');
    await settle();
    expect((await repos.settings.get()).notifications.kudos).toBe(true);
  });

  it('applies Larger buttons from the Local_Store', async () => {
    await open('/settings');
    await screen.findByTestId('settings-largerButtons', ALL);
    await press('settings-largerButtons');
    expect(useAccessStore.getState().largerButtons).toBe(true);
  });

  it('opens the Goal_Screen in Edit_Mode', async () => {
    const view = await open('/settings');
    await screen.findByTestId('settings-goal', ALL);
    await press('settings-goal');
    expect(view.getPathname()).toBe('/goal');
    expect(view.getSearchParams()).toEqual({ edit: '1' });
  });

  it('logs out, keeping the theme', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    const view = await open('/settings');
    await screen.findByTestId('settings-logout', ALL);
    await press('settings-logout');
    expect(view.getPathname()).toBe('/welcome');
    expect(useSessionStore.getState().signedIn).toBe(false);
    expect(useThemeStore.getState().name).toBe('spooky');
  });
});

describe('Places_Screen (64)', () => {
  it('lists the saved and club places and removes a saved one', async () => {
    const [saved] = await repos.place.saved();
    const { day, month } = dayAndMonth(saved.savedOn);
    await open('/places');
    expect(await screen.findByText(`Central Library, Mill Road · saved ${day} ${month}`, ALL)).toBeTruthy();
    expect(screen.getByText('Station Road · Night Shift meets here, Sundays 16:00', ALL)).toBeTruthy();
    await press('places-remove-The library steps');
    await settle();
    expect(screen.getByText('No places saved yet. Add one below, or save one when you propose a meet-up.', ALL)).toBeTruthy();
  });

  it('saves a search result "saved today" and clears the field', async () => {
    await open('/places');
    await screen.findByTestId('places-search', ALL);
    await fireEvent.changeText(screen.getByTestId('places-search', ALL), 'Riverside');
    await settle(6);
    await press('places-result-Riverside Library');
    await settle();
    expect(screen.getByText('Quay Street · saved today', ALL)).toBeTruthy();
    expect(screen.getByTestId('places-search', ALL).props.value).toBe('');
  });
});

describe('Account_Screen (65)', () => {
  it('holds a short password back and saves a long one', async () => {
    await open('/account');
    expect(screen.getByText('Confirmed', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('account-password', ALL), 'short');
    await settle();
    expect(screen.getByText('The minimum is 8.', ALL)).toBeTruthy();
    expect(screen.getByTestId('account-save', ALL).props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('account-password', ALL), 'a much longer one');
    await settle();
    // nothing is saved without the current password (UI review)
    expect(screen.getByTestId('account-save', ALL).props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('account-current', ALL), 'not it at all');
    await settle();
    await press('account-save');
    await settle();
    expect(screen.getByText('That is not your current password.', ALL)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('account-current', ALL), 'ravenquill9');
    await settle();
    await press('account-save');
    await settle();
    expect(screen.getByText('Saved', ALL)).toBeTruthy();
  });

  it('holds a changed email unconfirmed until its link is used', async () => {
    await open('/account');
    await fireEvent.changeText(screen.getByTestId('account-email', ALL), 'raven@mail.example');
    await fireEvent.changeText(screen.getByTestId('account-current', ALL), 'ravenquill9');
    await settle();
    await press('account-save');
    await settle();
    expect(await screen.findByText('Check your inbox to confirm', ALL)).toBeTruthy();
  });

  it('exports and shows no blocked readers', async () => {
    await open('/account');
    expect(await screen.findByText('None', ALL)).toBeTruthy();
    await press('account-export');
    await settle();
    expect(screen.getByText('A copy is on its way to your email', ALL)).toBeTruthy();
  });

  it('unblocks a blocked reader and drops the name', async () => {
    await repos.friend.block('pixel');
    await open('/account');
    expect(await screen.findByText('PixelPioneer', ALL)).toBeTruthy();
    await press('account-unblock-pixel');
    await settle();
    expect(screen.getByText('None', ALL)).toBeTruthy();
    expect(await repos.friend.blocked()).toHaveLength(0);
  });

  it('names what goes in the Delete_Sheet and deletes everything', async () => {
    const summary = await repos.auth.deletionSummary();
    const view = await open('/account');
    await press('account-delete');
    await settle();
    expect(screen.getByText('Delete your account?', ALL)).toBeTruthy();
    expect(
      screen.getByText(
        `Your shelf, the ${summary.streak}-day streak, ${summary.seals} wax seals and your notes go for good. Agreed swaps are called off. Races and clubs go on without you.`,
        ALL,
      ),
    ).toBeTruthy();
    await press('delete-all');
    await settle();
    expect(view.getPathname()).toBe('/welcome');
    expect(useSessionStore.getState().signedIn).toBe(false);
    expect(useAccessStore.getState().reduceMotion).toBe(false);
  });
});
