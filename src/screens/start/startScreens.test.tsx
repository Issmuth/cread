/**
 * The Welcome_Screen, Sign_Up_Screen and Log_In_Screen on Seed_Data (Requirements 20 and 21, 83.4):
 * what each shows by day and after dark, the form hints and error lines, and where the controls go.
 * The route tree mirrors `src/app/` with the real screens and stand-ins for the screens they open.
 */
// The screens load first, so they take jest.setup.ts's Reanimated stand-in: the testing library
// below mocks Reanimated again with `react-native-reanimated/mock`, which cannot load under Jest.
import { LogInScreen } from '@/screens/login/LogInScreen';
import { SignUpScreen } from '@/screens/signup/SignUpScreen';
import { WelcomeScreen } from '@/screens/welcome/WelcomeScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Platform, Text } from 'react-native';

import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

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

const tree = {
  _layout: RootLayout,
  welcome: WelcomeScreen,
  signup: SignUpScreen,
  login: LogInScreen,
  card: leaf('card'),
  today: leaf('today'),
};

const ALL = { includeHiddenElements: true } as const;

/** `renderRouter` turns on Jest's fake timers: let queries, mutations and navigation finish. */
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

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID, ALL));
  await settle();
}

async function type(testID: string, text: string) {
  await fireEvent.changeText(screen.getByTestId(testID, ALL), text);
  await settle();
}

beforeEach(async () => {
  client = testQueryClient();
  await installTestRepositories();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useSessionStore.getState().reset();
  useAccessStore.getState().update({ reduceMotion: true });
});

describe('Welcome_Screen (20)', () => {
  it('shows the alcove, wordmark, line and foot by day', async () => {
    await open('/welcome');
    expect(screen.getAllByTestId('alcove-spine', ALL)).toHaveLength(5);
    expect(screen.getByRole('header', { name: 'CREAD' })).toBeTruthy();
    expect(screen.getByText('Read the classics with friends, ten minutes a day.')).toBeTruthy();
    expect(screen.getByText('Free to read. Every book is in the public domain.')).toBeTruthy();
    expect(screen.getByTestId('welcome-alcove', ALL).props.accessibilityElementsHidden).toBe(true);
  });

  it('uses the night wordings after dark (20.4)', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await open('/welcome');
    expect(screen.getByRole('header', { name: 'Cread' })).toBeTruthy();
    expect(screen.getByText('Read the dark classics with friends, ten minutes a night.')).toBeTruthy();
    expect(screen.getByText('Free to read. Every author here is long dead.')).toBeTruthy();
    expect(screen.getByText('Create your reader card', ALL)).toBeTruthy();
  });

  it('opens Sign up and Log in (20.2, 20.3)', async () => {
    const view = await open('/welcome');
    await press('welcome-signup');
    expect(view.getPathname()).toBe('/signup');
    await act(async () => router.back());
    await settle();
    await press('welcome-login');
    expect(view.getPathname()).toBe('/login');
  });
});

describe('Sign_Up_Screen (21.1 to 21.5, 21.13, 21.14)', () => {
  it('opens with empty fields and the length hint for no characters', async () => {
    await open('/signup');
    expect(screen.getByTestId('signup-email', ALL).props.value).toBe('');
    expect(screen.getByTestId('signup-email', ALL).props.placeholder).toBe('you@example.com');
    expect(screen.getByTestId('signup-password', ALL).props.placeholder).toBe('At least 8 characters');
    expect(screen.getByText('0 characters. The minimum is 8.')).toBeTruthy();
    expect(screen.getByTestId('signup-create', ALL)).toBeDisabled();
  });

  it('counts the password and makes Create account available from 8 characters', async () => {
    await open('/signup');
    await type('signup-email', 'raven@mail.example');
    await type('signup-password', 'a');
    expect(screen.getByText('1 character. The minimum is 8.')).toBeTruthy();
    await type('signup-password', 'a b c d');
    expect(screen.getByText('7 characters. The minimum is 8.')).toBeTruthy();
    expect(screen.getByTestId('signup-create', ALL)).toBeDisabled();
    await type('signup-password', 'ravenquill9');
    expect(screen.getByText('11 characters. The minimum is 8.')).toBeTruthy();
    expect(screen.getByTestId('signup-create', ALL)).toBeEnabled();
  });

  it('shows the email hint while the text is not an email address', async () => {
    await open('/signup');
    await type('signup-password', 'ravenquill9');
    await type('signup-email', 'raven@');
    expect(screen.getByText('This is not an email address.')).toBeTruthy();
    expect(screen.getByTestId('signup-create', ALL)).toBeDisabled();
    await type('signup-email', '');
    expect(screen.queryByText('This is not an email address.')).toBeNull();
  });

  it('creates the account and opens the Card_Screen (21.4)', async () => {
    const view = await open('/signup');
    await type('signup-email', '  raven@mail.example ');
    await type('signup-password', 'ravenquill9');
    await press('signup-create');
    expect(view.getPathname()).toBe('/card');
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, onboardingDone: false, email: 'raven@mail.example' });
  });

  it('refuses an email that has an account until the email changes (21.14)', async () => {
    const view = await open('/signup');
    await type('signup-email', 'Corvid@mail.example');
    await type('signup-password', 'ravenquill9');
    await press('signup-create');
    expect(view.getPathname()).toBe('/signup');
    expect(screen.getByText('This email already has an account.')).toBeTruthy();
    expect(screen.getByTestId('signup-email', ALL).props.value).toBe('Corvid@mail.example');
    expect(useSessionStore.getState().signedIn).toBe(false);
    await type('signup-email', 'Corvid@mail.exampl');
    expect(screen.queryByText('This email already has an account.')).toBeNull();
  });

  it('signs in with a provider whatever the fields hold (21.5)', async () => {
    const view = await open('/signup');
    await type('signup-email', 'not an email');
    await press('signup-apple');
    expect(view.getPathname()).toBe('/card');
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, onboardingDone: false });
  });
});

describe('Sign in with Apple on Android (36.9)', () => {
  const os = Platform.OS;
  afterEach(() => Object.defineProperty(Platform, 'OS', { value: os, configurable: true }));

  it('shows Google alone on the Sign_Up_Screen and the Log_In_Screen', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    await open('/signup');
    expect(screen.queryByTestId('signup-google')).toBeTruthy();
    expect(screen.queryByTestId('signup-apple')).toBeNull();
    await open('/login');
    expect(screen.queryByTestId('login-google')).toBeTruthy();
    expect(screen.queryByTestId('login-apple')).toBeNull();
  });
});

describe('Log_In_Screen (21.6 to 21.12)', () => {
  it('rejects a wrong pair, keeps the values and clears the line on a change (21.8)', async () => {
    const view = await open('/login');
    await type('login-email', 'corvid@mail.example');
    await type('login-password', 'wrongpass');
    await press('login-submit');
    expect(view.getPathname()).toBe('/login');
    expect(screen.getByText('Email or password is wrong.')).toBeTruthy();
    expect(screen.getByTestId('login-password', ALL).props.value).toBe('wrongpass');
    await type('login-password', 'wrongpas');
    expect(screen.queryByText('Email or password is wrong.')).toBeNull();
  });

  it('rejects empty fields (21.8)', async () => {
    await open('/login');
    await press('login-submit');
    expect(screen.getByText('Email or password is wrong.')).toBeTruthy();
  });

  it('logs in and opens Today with the history cleared (21.7)', async () => {
    const view = await open('/welcome');
    await press('welcome-login');
    await type('login-email', ' CORVID@mail.example ');
    await type('login-password', 'ravenquill9');
    await press('login-submit');
    await settle();
    expect(view.getPathname()).toBe('/today');
    expect(router.canGoBack()).toBe(false);
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, onboardingDone: true });
  });

  it('sends the reset and sign-in links only for a valid address (21.9, 21.10, 21.12)', async () => {
    await open('/login');
    expect(screen.getByTestId('login-reset', ALL)).toBeDisabled();
    expect(screen.getByTestId('login-link', ALL)).toBeDisabled();
    // a tap before the email is typed says what is missing, under the control tapped
    await press('login-link');
    expect(screen.getAllByText('Type your email above first.')).toHaveLength(1);
    await press('login-reset');
    expect(screen.getAllByText('Type your email above first.')).toHaveLength(1);
    await type('login-email', 'corvid@mail.example');
    expect(screen.queryByText('Type your email above first.')).toBeNull();
    await press('login-reset');
    expect(screen.getByText('Reset link sent. Check your email')).toBeTruthy();
    await press('login-link');
    expect(screen.getByText('Link sent. Check your email')).toBeTruthy();
    await type('login-email', 'corvid@');
    expect(screen.getByText('Reset link sent. Check your email')).toBeTruthy();
    expect(screen.getByText('Link sent. Check your email')).toBeTruthy();
  });

  it('returns to the Log_In_Screen already in the history (21.11)', async () => {
    const view = await open('/login');
    await press('login-signup');
    expect(view.getPathname()).toBe('/signup');
    await press('signup-login');
    expect(view.getPathname()).toBe('/login');
    expect(router.canGoBack()).toBe(false);
  });
});
