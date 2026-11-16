import { act, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { AccessibilityInfo, Text } from 'react-native';

import { useAccessStore } from '@/state/access';
import { useAidsStore } from '@/state/aids';
import { useThemeStore } from '@/state/theme';

import { applyTheme } from './applyTheme';
import { nativeTextStyle } from './textStyle';
import { ThemedText } from './ThemedText';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { dayTokens, MAX_FONT_SCALE, spookyTokens } from './tokens';
import { useMotionPolicy } from './useMotionPolicy';

function ThemeName() {
  const { name, tokens } = useTheme();
  return <Text testID="theme">{`${name} ${tokens.colour.paper}`}</Text>;
}

function Calm() {
  return <Text testID="calm">{String(useMotionPolicy())}</Text>;
}

beforeEach(() => {
  useThemeStore.getState().reset();
  useAidsStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('ThemeProvider (3.6, 3.7, 4.9)', () => {
  test('provides the saved theme, and re-renders consumers when the theme is applied', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await render(
      <ThemeProvider>
        <ThemeName />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('theme')).toHaveTextContent(`spooky ${spookyTokens.colour.paper}`);
    await act(async () => {
      applyTheme('day');
    });
    expect(screen.getByTestId('theme')).toHaveTextContent(`day ${dayTokens.colour.paper}`);
  });

  test('useTheme outside the provider throws', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<ThemeName />)).rejects.toThrow('inside <ThemeProvider>');
    jest.restoreAllMocks();
  });
});

describe('applyTheme (4.3, 4.8)', () => {
  test('saves the theme and sets Paper to Night for spooky, Aged for day, replacing Sharp', () => {
    useAidsStore.getState().update({ paper: 'contrast' });
    expect(applyTheme('spooky')).toBe(true);
    expect(useThemeStore.getState().name).toBe('spooky');
    expect(useAidsStore.getState().paper).toBe('night');
    expect(JSON.parse(Storage.getItemSync('cread.theme') ?? '')).toEqual({ version: 1, state: { name: 'spooky' } });

    useAidsStore.getState().update({ paper: 'contrast' });
    expect(applyTheme('day')).toBe(true);
    expect(useThemeStore.getState().name).toBe('day');
    expect(useAidsStore.getState().paper).toBe('parchment');
  });

  test('applying the active theme changes nothing', () => {
    useAidsStore.getState().update({ paper: 'contrast' });
    expect(applyTheme('day')).toBe(false);
    expect(useAidsStore.getState().paper).toBe('contrast');
  });
});

describe('ThemedText (73.2)', () => {
  test('draws the theme face in ink, scaling up to the token cap', async () => {
    await render(
      <ThemeProvider>
        <ThemedText textStyle="obH2">Pick your room</ThemedText>
      </ThemeProvider>,
    );
    const text = screen.getByText('Pick your room');
    expect(text.props.maxFontSizeMultiplier).toBe(MAX_FONT_SCALE);
    expect(text.props.allowFontScaling).toBe(true);
    expect(text).toHaveStyle({ fontFamily: 'Orbitron-700', fontSize: 24, color: dayTokens.colour.ink });
    await act(async () => {
      applyTheme('spooky');
    });
    expect(screen.getByText('Pick your room')).toHaveStyle({
      fontFamily: 'Cinzel-700',
      fontSize: 25,
      color: spookyTokens.colour.ink,
    });
  });

  test('maps one text-shadow layer and leaves several to their component', () => {
    expect(nativeTextStyle(dayTokens.text.spineSpan)).toMatchObject({
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 0,
      textShadowColor: 'rgba(0,0,0,0.8)',
    });
    expect(nativeTextStyle(dayTokens.text.wordmark).textShadowColor).toBeUndefined();
    expect(nativeTextStyle(dayTokens.text.wordmark)).toMatchObject({ fontFamily: 'Orbitron-800', letterSpacing: 6.16 });
  });
});

describe('useMotionPolicy (71.1)', () => {
  test('follows the in-app setting and the OS setting at once', async () => {
    let osListener: ((enabled: boolean) => void) | undefined;
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const addListener = (event: string, handler: (enabled: boolean) => void) => {
      if (event === 'reduceMotionChanged') osListener = handler;
      return { remove: () => {} };
    };
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation(addListener as unknown as typeof AccessibilityInfo.addEventListener);

    await render(<Calm />);
    expect(screen.getByTestId('calm')).toHaveTextContent('false');

    await act(async () => {
      useAccessStore.getState().update({ reduceMotion: true });
    });
    expect(screen.getByTestId('calm')).toHaveTextContent('true');

    await act(async () => {
      useAccessStore.getState().update({ reduceMotion: false });
      osListener?.(true);
    });
    expect(screen.getByTestId('calm')).toHaveTextContent('true');

    await act(async () => {
      osListener?.(false);
    });
    expect(screen.getByTestId('calm')).toHaveTextContent('false');
    jest.restoreAllMocks();
  });
});
