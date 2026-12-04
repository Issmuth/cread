import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { CreadScreen } from '@/components/frame';
import { markSplashGone } from '@/navigation/splash';
import { useAccessStore } from '@/state/access';
import { useGuideStore } from '@/state/guide';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { GuideHost } from './GuideHost';
import { endTour, setGuideEnabled, startTour, useGuideRun } from './guideRun';
import { GuideTarget } from './GuideTarget';
import { HELLO, TOURS, tourStepIds } from './tours';
import { SETTLE_MS } from './useTourTrigger';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 16, left: 0, right: 0 }),
}));
// outside a navigator every screen counts as focused
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const HIDDEN = { includeHiddenElements: true } as const;

async function draw() {
  await render(
    <ThemeProvider>
      <GuideHost />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  useGuideStore.getState().reset();
  useThemeStore.getState().reset();
  // calm: nothing flies, so each tip shows and leaves at once
  useAccessStore.getState().update({ reduceMotion: true });
  const run = useGuideRun.getState().run;
  if (run !== null) endTour({ key: run.key });
});

describe('GuideHost', () => {
  test('Folio greets the reader by name in the checkpoint dialog, and "Got it" ends the tour with the greeting seen', async () => {
    startTour('today', [HELLO]);
    await draw();
    expect(await screen.findByTestId('guide-line', HIDDEN)).toHaveTextContent(/Hello, I'm Folio/);
    expect(screen.getByTestId('guide-plate', HIDDEN)).toHaveTextContent('Folio');
    fireEvent.press(screen.getByText('Got it', HIDDEN));
    await waitFor(() => expect(useGuideRun.getState().run).toBeNull());
    expect(useGuideStore.getState().seen).toEqual(['hello']);
  });

  test('after dark the guide is the ghost of Folio', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    startTour('today', [HELLO]);
    await draw();
    expect(await screen.findByTestId('guide-plate', HIDDEN)).toHaveTextContent("Folio's ghost");
    expect(screen.getByTestId('guide-line', HIDDEN)).toHaveTextContent(/I haunt these pages/);
  });

  test('"Skip tips" counts every tip of the screen as seen, those still waiting too', async () => {
    startTour('today', [HELLO, ...TOURS.today]);
    await draw();
    fireEvent.press(await screen.findByTestId('guide-skip', HIDDEN));
    await waitFor(() => expect(useGuideRun.getState().run).toBeNull());
    expect(useGuideStore.getState().seen).toEqual(tourStepIds('today'));
  });

  test('a tip whose target has gone is passed over and stays unseen', async () => {
    startTour('club', TOURS.club);
    await draw();
    await waitFor(() => expect(useGuideRun.getState().run).toBeNull());
    expect(useGuideStore.getState().seen).toEqual([]);
  });
});

describe('a screen with a tour', () => {
  beforeEach(() => {
    setGuideEnabled(true);
    markSplashGone();
    useSessionStore.getState().update({ signedIn: true, onboardingDone: true });
  });
  afterEach(() => setGuideEnabled(false));

  test('starts its tour once settled, with the greeting and the tips whose targets are there', async () => {
    await render(
      <ThemeProvider>
        <CreadScreen guide="club" testID="screen">
          <GuideTarget id="pick">
            <Text>Book club</Text>
          </GuideTarget>
        </CreadScreen>
      </ThemeProvider>,
    );
    await waitFor(() => expect(useGuideRun.getState().run?.steps.map((s) => s.id)).toEqual(['hello', 'club.pick']), {
      timeout: SETTLE_MS + 1500,
    });
    expect(useGuideRun.getState().run?.tour).toBe('club');
  });

  test('starts nothing once its tips are seen, or with the tips turned off', async () => {
    useGuideStore.getState().update({ seen: ['hello', 'club.pick'] });
    const { rerender } = await render(
      <ThemeProvider>
        <CreadScreen guide="club" testID="screen">
          <GuideTarget id="pick" />
        </CreadScreen>
      </ThemeProvider>,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, SETTLE_MS + 300)));
    expect(useGuideRun.getState().run).toBeNull();

    useGuideStore.getState().update({ seen: [], off: true });
    await rerender(
      <ThemeProvider>
        <CreadScreen guide="club" testID="screen">
          <GuideTarget id="pick" />
        </CreadScreen>
      </ThemeProvider>,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, SETTLE_MS + 300)));
    expect(useGuideRun.getState().run).toBeNull();
  });
});
