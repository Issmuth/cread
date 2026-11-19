import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View, type HostInstance } from 'react-native';
import { Easing, withTiming } from 'react-native-reanimated';

import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { BottomSheet } from './BottomSheet';
import { SHEET_MS } from './sheetLayout';
import { closeTopSheet, sheetRegistry } from './sheetRegistry';

// Reanimated 4.7.1 cannot be imported under Jest; the animation runtime is replaced at the module
// boundary as in controls.test.tsx: shared values are plain boxes, timings land at once.
jest.mock('react-native-reanimated', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View: MockView },
    createAnimatedComponent: <P,>(component: P) => component,
    Easing: { bezier: jest.fn(() => (t: number) => t) },
    useSharedValue: <T,>(initial: T) => {
      const { useRef: useMockRef } = jest.requireActual<typeof import('react')>('react');
      const box = useMockRef({
        value: initial,
        get: () => box.current.value,
        set: (next: T) => {
          box.current.value = next;
        },
      });
      return box.current;
    },
    useAnimatedStyle: (worklet: () => object) => worklet(),
    withTiming: jest.fn(<T,>(target: T) => target),
  };
});
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
let mockFocused = true;
// the screen's focus as its frame passes it down
jest.mock('@/components/frame/screenFocus', () => ({ useScreenFocused: () => mockFocused }));

const LABEL = 'Your clubs';

interface HarnessProps {
  readonly dictionary?: boolean;
  readonly onClosed?: () => void;
}

// The harness's focus targets, read by the focus tests.
const targets: { opener: HostInstance | null; first: HostInstance | null } = { opener: null, first: null };

function Harness({ dictionary = false, onClosed }: HarnessProps) {
  const [open, setOpen] = useState(false);
  const [pagePresses, setPagePresses] = useState(0);
  const opener = useRef<HostInstance>(null);
  const first = useRef<HostInstance>(null);
  useEffect(() => {
    targets.opener = opener.current;
    targets.first = first.current;
  });
  const close = () => {
    onClosed?.();
    setOpen(false);
  };
  return (
    <View>
      <Pressable ref={opener} accessibilityRole="button" accessibilityLabel="Open" onPress={() => setOpen(true)} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Page word"
        onPress={() => setPagePresses((n) => n + 1)}
      />
      <Text testID="page-presses">{pagePresses}</Text>
      <BottomSheet
        testID="sheet"
        open={open}
        onClose={close}
        accessibilityLabel={LABEL}
        kind={dictionary ? 'dictionary' : 'options'}
        closeOnOutsideTap={!dictionary}
        initialFocusRef={first}
        returnFocusRef={opener}
      >
        <View ref={first} accessible accessibilityRole="header" accessibilityLabel="Heading" />
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} />
      </BottomSheet>
    </View>
  );
}

async function draw(props: HarnessProps = {}) {
  await render(
    <ThemeProvider>
      <Harness {...props} />
    </ThemeProvider>,
  );
}

const sheet = () => screen.queryByLabelText(LABEL);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

let focusSpy: jest.SpyInstance;

// Names the harness targets that received a focus event (host instances are compared by identity;
// a deep diff of them is too large to print).
function focusedTargets(): string[] {
  return focusSpy.mock.calls.map(([target, event]: [unknown, unknown]) => {
    if (event !== 'focus') return String(event);
    if (target === targets.first) return 'first';
    if (target === targets.opener) return 'opener';
    return 'other';
  });
}

beforeEach(() => {
  mockFocused = true;
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  jest.mocked(withTiming).mockClear();
  focusSpy = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => undefined);
});

afterEach(() => {
  focusSpy.mockRestore();
  while (closeTopSheet());
});

describe('BottomSheet open and close (18.2, 18.3)', () => {
  test('hidden until opened, then labelled with its aria-label and showing its controls', async () => {
    await draw();
    expect(sheet()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await press('Open');
    expect(sheet()).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  test('slides with the Prototype curve over 320 ms and stays drawn until the slide ends', async () => {
    await draw();
    await press('Open');
    expect(Easing.bezier).toHaveBeenCalledWith(0.2, 0.9, 0.3, 1);
    expect(withTiming).toHaveBeenLastCalledWith(1, { duration: SHEET_MS, easing: expect.any(Function) });

    await press('Close');
    expect(withTiming).toHaveBeenLastCalledWith(0, { duration: SHEET_MS, easing: expect.any(Function) });
    expect(sheet()).not.toBeNull();
    await waitFor(() => expect(sheet()).toBeNull(), { timeout: SHEET_MS * 4 });
  });

  test('under the Motion_Policy it opens and closes with no slide', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    await draw();
    await press('Open');
    expect(sheet()).not.toBeNull();
    await press('Close');
    expect(sheet()).toBeNull();
    expect(withTiming).not.toHaveBeenCalled();
  });
});

describe('BottomSheet outside tap (18.4)', () => {
  test('a tap above an options sheet closes it', async () => {
    const onClosed = jest.fn();
    await draw({ onClosed });
    await press('Open');
    await fireEvent.press(screen.getByTestId('sheet-outside'));
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  test('the Dictionary_Sheet has no outside catcher, so taps reach the page', async () => {
    const onClosed = jest.fn();
    await draw({ dictionary: true, onClosed });
    await press('Open');
    expect(screen.queryByTestId('sheet-outside')).toBeNull();
    // The open sheet is modal for screen readers, so the page is hidden from role queries; a touch
    // on the page still reaches it.
    await fireEvent.press(screen.getByLabelText('Page word', { includeHiddenElements: true }));
    expect(screen.getByTestId('page-presses', { includeHiddenElements: true })).toHaveTextContent('1');
    expect(onClosed).not.toHaveBeenCalled();
    expect(sheet()).not.toBeNull();
  });
});

describe('BottomSheet and the sheet registry (16.10)', () => {
  test('Android back closes the open sheet first, then passes on', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    await draw();
    expect(sheetRegistry.count()).toBe(0);
    await press('Open');
    expect(sheetRegistry.count()).toBe(1);

    let handled = false;
    await act(() => {
      handled = closeTopSheet();
    });
    expect(handled).toBe(true);
    expect(sheet()).toBeNull();
    expect(sheetRegistry.count()).toBe(0);
    expect(closeTopSheet()).toBe(false);
  });

  test('a sheet on a screen without focus is not registered', async () => {
    mockFocused = false;
    await draw();
    await press('Open');
    expect(sheet()).not.toBeNull();
    expect(sheetRegistry.count()).toBe(0);
  });
});

describe('BottomSheet focus (18.5, 18.6)', () => {
  test('focus moves to the first element on open and back to the opener after closing', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    await draw();
    await press('Open');
    expect(targets.first).not.toBeNull();
    await waitFor(() => expect(focusedTargets()).toContain('first'));

    focusSpy.mockClear();
    await press('Close');
    expect(targets.opener).not.toBeNull();
    expect(focusedTargets()).toEqual(['opener']);
  });

  test('the sheet is a modal for VoiceOver while drawn', async () => {
    await draw();
    await press('Open');
    expect(screen.getByLabelText(LABEL)).toHaveProp('accessibilityViewIsModal', true);
  });
});
