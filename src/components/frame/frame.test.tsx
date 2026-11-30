import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { systemBars } from '@/theme/systemBarsController';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens, spookyTokens } from '@/theme/tokens';

import { CreadScreen } from './CreadScreen';
import { floatingBarPlacement, frameMetrics, statusFadeHeight } from './frameLayout';
import { TabBar } from './TabBar';
import { setStagedArrival } from './arrivalStaging';

// Reanimated 4.7.1 cannot be imported under Jest: jest.setup.ts replaces it with the shared stand-in
// (jest/mocks/reanimated.ts): shared values are plain boxes, timings land at once. The frame's
// Gesture Handler touch observer needs that stand-in's `isSharedValue`.

// The frame reads the device's Safe_Area_Insets; tests set them per case.
let mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockInsets,
}));

// Screens publish system bar colours while focused; outside a navigator every screen counts as focused.
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const size = dayTokens.size;

/** The frame's drawn layers are hidden from screen readers, so queries must include hidden elements. */
const HIDDEN = { includeHiddenElements: true } as const;

function flat(style: unknown): ViewStyle {
  return StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};
}

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('frameMetrics (19.4, 19.7, 19.8, 19.9)', () => {
  const none = { top: 0, bottom: 0 };
  const notch = { top: 59, bottom: 34 };

  test('with no insets the Prototype paddings apply', () => {
    expect(frameMetrics('screen', size, none).padding).toEqual({ top: 58, bottom: 112, horizontal: 20 });
    expect(frameMetrics('tabs', size, none).padding).toEqual({ top: 58, bottom: 112, horizontal: 20 });
    expect(frameMetrics('chat', size, none).padding).toEqual({ top: 58, bottom: 104, horizontal: 20 });
    expect(frameMetrics('onboarding', size, none).padding).toEqual({ top: 54, bottom: 26, horizontal: 24 });
    expect(frameMetrics('readerMenu', size, none).padding).toEqual({ top: 54, bottom: 22, horizontal: 20 });
    expect(frameMetrics('checkpoint', size, none).padding).toEqual({ top: 54, bottom: 24, horizontal: 20 });
  });

  test('the scroll area runs edge to edge, under the status bar and the navigation bar', () => {
    expect(frameMetrics('screen', size, notch).area).toEqual({ top: 0, bottom: 0 });
    expect(frameMetrics('tabs', size, none).area).toEqual({ top: 0, bottom: 0 });
  });

  test('the content starts at the larger of the inset and the Prototype padding', () => {
    // from the screen's top: max(59, 58) = 59
    expect(frameMetrics('screen', size, notch).padding.top).toBe(59);
    // max(47, 54) = 54
    expect(frameMetrics('onboarding', size, { top: 47, bottom: 0 }).padding.top).toBe(54);
  });

  test('without a bar the content ends at the larger of the inset and the Prototype padding', () => {
    expect(frameMetrics('screen', size, notch).padding.bottom).toBe(112);
    expect(frameMetrics('onboarding', size, notch).padding.bottom).toBe(34);
    expect(frameMetrics('checkpoint', size, { top: 0, bottom: 20 }).padding.bottom).toBe(24);
  });

  test('a bar floats 14 pt above the navigation bar, with the content 32 or 24 pt above it', () => {
    expect(frameMetrics('tabs', size, notch).padding.bottom).toBe(34 + 14 + 66 + 32);
    expect(frameMetrics('chat', size, notch).padding.bottom).toBe(34 + 14 + 66 + 24);
    expect(floatingBarPlacement('tabs', size, 34)).toEqual({ left: 12, right: 12, bottom: 34 + 14, height: 66 });
    expect(floatingBarPlacement('composer', size, 0)).toEqual({ left: 12, right: 12, bottom: 14, height: 66 });
  });

  test('the Reader_Screen and Aids_Screen neither scroll nor show the Status_Fade', () => {
    for (const layout of ['reader', 'aids'] as const) {
      expect(frameMetrics(layout, size, notch)).toEqual({
        area: { top: 0, bottom: 0 },
        scrolls: false,
        statusFade: false,
        padding: { top: 0, bottom: 0, horizontal: 0 },
      });
    }
  });

  test('the Status_Fade is as tall as the larger of 48 pt and the top inset', () => {
    expect(statusFadeHeight(size, 0)).toBe(48);
    expect(statusFadeHeight(size, 59)).toBe(59);
  });
});

describe('CreadScreen (19.1, 19.2, 19.3, 2.6)', () => {
  test('a tab screen pads its scroll content for the insets and the Tab_Bar', async () => {
    mockInsets = { top: 59, bottom: 34, left: 0, right: 0 };
    await draw(<CreadScreen layout="tabs" />);
    const scroll = screen.getByTestId('frame-scroll');
    expect(flat(scroll.props.style)).toMatchObject({ top: 0, bottom: 0 });
    expect(flat(scroll.props.contentContainerStyle)).toMatchObject({
      paddingTop: 59,
      paddingBottom: 34 + 112,
      paddingHorizontal: 20,
    });
    expect(scroll.props.showsVerticalScrollIndicator).toBe(false);
    expect(flat(screen.getByTestId('status-fade', HIDDEN).props.style)).toMatchObject({ height: 59, top: 0 });
  });

  test('an onboarding screen uses the .ob paddings when the insets are smaller', async () => {
    mockInsets = { top: 24, bottom: 16, left: 0, right: 0 };
    await draw(<CreadScreen layout="onboarding" />);
    expect(flat(screen.getByTestId('frame-scroll').props.contentContainerStyle)).toMatchObject({
      paddingTop: 54,
      paddingBottom: 26,
      paddingHorizontal: 24,
    });
    expect(flat(screen.getByTestId('status-fade', HIDDEN).props.style).height).toBe(48);
  });

  test('a paper screen draws paper under the --tex tile and publishes paper for the bars', async () => {
    await draw(<CreadScreen />);
    expect(flat(screen.getByTestId('frame-paper', HIDDEN).props.style).backgroundColor).toBe(dayTokens.colour.paper);
    expect(screen.getByTestId('frame-tex', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('frame-vignette', HIDDEN)).toBeNull();
    expect(systemBars.current()).toEqual({ status: 'dark', statusHidden: false, navigation: 'dark' });
  });

  test('a dark screen draws coal with no texture and gets light bar content', async () => {
    await draw(<CreadScreen layout="checkpoint" dark />);
    expect(flat(screen.getByTestId('frame-paper', HIDDEN).props.style).backgroundColor).toBe(dayTokens.colour.coal);
    expect(screen.queryByTestId('frame-tex', HIDDEN)).toBeNull();
    expect(flat(screen.getByTestId('status-fade', HIDDEN).props.style).backgroundImage).toContain(dayTokens.colour.coal);
    expect(systemBars.current().status).toBe('light');
  });

  test('the Spooky_Theme adds the vignette', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen />);
    // the vignette is all inset layers, drawn on a layer of their own (InsetShadow.tsx)
    expect(flat(screen.getByTestId('frame-vignette-inset', HIDDEN).props.style).boxShadow).toEqual(spookyTokens.shadow.phone);
    expect(flat(screen.getByTestId('frame-paper', HIDDEN).props.style).backgroundColor).toBe(spookyTokens.colour.paper);
  });

  test('the Reader_Screen has no scroll area or Status_Fade and hides the status bar', async () => {
    await draw(<CreadScreen layout="reader" />);
    expect(screen.queryByTestId('frame-scroll')).toBeNull();
    expect(screen.queryByTestId('status-fade', HIDDEN)).toBeNull();
    expect(screen.getByTestId('frame-fixed')).toBeTruthy();
    expect(systemBars.current().statusHidden).toBe(true);
  });

  test('the webs and haunt slots never take touches and stack behind and in front', async () => {
    await draw(<CreadScreen webs={null} haunt={null} />);
    const webs = screen.getByTestId('frame-webs');
    const haunt = screen.getByTestId('frame-haunt');
    expect(webs.props.pointerEvents).toBe('none');
    expect(haunt.props.pointerEvents).toBe('none');
    expect(flat(webs.props.style).zIndex).toBe(0);
    expect(flat(haunt.props.style).zIndex).toBe(9);
  });
});

describe('TabBar (16.3, 16.4, 16.7, 19.9)', () => {
  test('five tabs in order, the current one selected and labelled visibly', async () => {
    await draw(<TabBar current="library" onSelect={jest.fn()} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual(['Today', 'Library', 'Compete', 'Club', 'You']);
    expect(screen.getByRole('tab', { name: 'Library' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Today' })).not.toBeSelected();
    expect(screen.getByText('Library')).toBeTruthy();
    expect(screen.queryByText('Today')).toBeNull();
  });

  test('a press selects the tab, including the current one', async () => {
    const onSelect = jest.fn();
    await draw(<TabBar current="club" onSelect={onSelect} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Compete' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Club' }));
    expect(onSelect.mock.calls).toEqual([['races'], ['club']]);
  });

  test('the bar sits 12 pt in and 14 pt above the navigation bar', async () => {
    mockInsets = { top: 0, bottom: 34, left: 0, right: 0 };
    await draw(<TabBar current="today" onSelect={jest.fn()} />);
    expect(flat(screen.getByTestId('tab-bar').props.style)).toMatchObject({
      left: 12,
      right: 12,
      bottom: 34 + 14,
      height: 66,
      borderWidth: 5,
      borderRadius: 28,
      backgroundColor: dayTokens.colour.well,
    });
  });

  test('in the Spooky_Theme the Today tab reads Tonight', async () => {
    await draw(<TabBar current="today" onSelect={jest.fn()} />);
    expect(screen.getByText('Today')).toBeTruthy();
    await act(async () => {
      useThemeStore.getState().update({ name: 'spooky' });
    });
    expect(screen.getByRole('tab', { name: 'Tonight' })).toBeSelected();
    expect(screen.getByText('Tonight')).toBeTruthy();
  });
});

describe('arrival (the frame first, then its contents, then the spooky layer)', () => {
  beforeEach(() => setStagedArrival(true));
  afterEach(() => setStagedArrival(false));

  test('a new frame draws its paper first and its contents and decorations after it', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await render(
      <ThemeProvider>
        <CreadScreen spooky="today">
          <Text>contents</Text>
        </CreadScreen>
      </ThemeProvider>,
    );
    // the contents come in the transition that follows the first commit
    expect(screen.getByTestId('frame-paper', HIDDEN)).toBeTruthy();
    await waitFor(() => expect(screen.getByText('contents')).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('frame-haunt', HIDDEN)).toBeTruthy());
  });
});
