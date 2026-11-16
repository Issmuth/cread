import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { liquidEffect } from './liquidEffects';
import { LiquidElement } from './LiquidElement';

let mockFocused = true;
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));

interface FrameDriver {
  __runFrame: (timestamp: number) => void;
  __activeFrameCallbacks: () => number;
  __setMeasure: (rect: { x: number; y: number; width: number; height: number; pageX: number; pageY: number } | null) => void;
  __resetMeasure: () => void;
}
const frames = jest.requireMock<FrameDriver>('react-native-reanimated');

const HIDDEN = { includeHiddenElements: true };

async function draw(ui = <Bar />) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
  await fireEvent(screen.getByTestId('bar', HIDDEN), 'layout', { nativeEvent: { layout: { width: 300, height: 11 } } });
}

function Bar() {
  return (
    <LiquidElement kind="bar" index={0} progress={0.4} testID="bar" plain={<Text>plain</Text>}>
      <Text>glass</Text>
    </LiquidElement>
  );
}

beforeEach(() => {
  mockFocused = true;
  frames.__resetMeasure();
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('LiquidElement (70.5, 70.11, 70.13 to 70.15)', () => {
  test('draws only its plain look in the Day_Theme', async () => {
    await draw();
    expect(screen.getByText('plain', HIDDEN)).toBeTruthy();
    expect(screen.getByText('glass', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('liquid-canvas', HIDDEN)).toBeNull();
    expect(frames.__activeFrameCallbacks()).toBe(0);
  });

  test('in the Spooky_Theme on view, mounts one canvas and runs one frame callback', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw();
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
    expect(frames.__activeFrameCallbacks()).toBe(1);
    await act(async () => {
      frames.__runFrame(1000);
      frames.__runFrame(1100);
    });
    // drawing did not throw: the element was not switched to its plain look
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
    expect(frames.__activeFrameCallbacks()).toBe(1);
  });

  test('stops and unmounts its canvas when the screen loses focus', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw();
    mockFocused = false;
    await screen.rerender(
      <ThemeProvider>
        <Bar />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('liquid-canvas', HIDDEN)).toBeNull();
    expect(frames.__activeFrameCallbacks()).toBe(0);
  });

  test('stays plain while it lies outside the visible area plus 60 pt', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    frames.__setMeasure({ x: 0, y: 0, width: 300, height: 11, pageX: 0, pageY: 5000 });
    await draw();
    expect(screen.queryByTestId('liquid-canvas', HIDDEN)).toBeNull();
    expect(frames.__activeFrameCallbacks()).toBe(0);
  });

  test('stops when the theme goes back to day', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw();
    await act(async () => useThemeStore.getState().update({ name: 'day' }));
    expect(screen.queryByTestId('liquid-canvas', HIDDEN)).toBeNull();
    expect(frames.__activeFrameCallbacks()).toBe(0);
  });

  test('keeps the plain look on the web, where RuntimeEffect does not compile', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    expect(liquidEffect('blood')).toBeNull();
    expect(liquidEffect('wax')).toBeNull();
  });
});
