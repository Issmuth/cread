/** "Explore the demo" on a review build (launch task 3.6), against the Mock_Backend's demo account. */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in.
import { LogInScreen } from '@/screens/login/LogInScreen';
import { SignUpScreen } from '@/screens/signup/SignUpScreen';
import { WelcomeScreen } from '@/screens/welcome/WelcomeScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Platform, Text } from 'react-native';

import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

// a review build against the Cread_API: the demo account set, no Google client ID
jest.mock('./providers', () => ({
  ...jest.requireActual('./providers'),
  demoAccount: () => ({ email: 'corvid@mail.example', password: 'ravenquill9' }),
  offersGoogleSignIn: () => false,
}));

jest.setTimeout(30_000);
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
const tree = { _layout: RootLayout, welcome: WelcomeScreen, signup: SignUpScreen, login: LogInScreen, card: leaf('card'), today: leaf('today') };
const ALL = { includeHiddenElements: true } as const;

async function settle() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(50);
  });
}
async function open(url: string) {
  const view = await renderRouter(tree, { initialUrl: url });
  await settle();
  await settle();
  return view;
}

const os = Platform.OS;
beforeEach(async () => {
  client = testQueryClient();
  await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useSessionStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
});
afterEach(() => Object.defineProperty(Platform, 'OS', { value: os, configurable: true }));

describe('Explore the demo (launch task 3.6)', () => {
  it('signs in to the demo account from the Welcome_Screen and opens Today', async () => {
    const view = await open('/welcome');
    await fireEvent.press(screen.getByTestId('welcome-demo', ALL));
    await settle();
    await settle();
    expect(view.getPathname()).toBe('/today');
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, email: 'corvid@mail.example' });
  });

  it('offers it on the Log_In_Screen, with no Google or Apple button on Android', async () => {
    await open('/login');
    expect(screen.getByTestId('login-demo', ALL)).toBeTruthy();
    expect(screen.queryByTestId('login-google', ALL)).toBeNull();
    expect(screen.queryByTestId('login-apple', ALL)).toBeNull();
    // the Sign_Up_Screen has no provider at all here, so no "or" either
    await open('/signup');
    expect(screen.queryByTestId('signup-google', ALL)).toBeNull();
    expect(screen.queryByText('or', ALL)).toBeNull();
  });
});
