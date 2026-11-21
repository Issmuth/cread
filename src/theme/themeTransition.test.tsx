import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ThemeTransitionOverlay } from '@/components/transition/ThemeTransitionOverlay';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';

import { applyTheme } from './applyTheme';
import { ThemeProvider } from './ThemeProvider';
import { createThemeTransitionController, type ThemeTransitionController } from './themeTransition';
import type { ThemeName } from './types';
import { useThemeTransition } from './useThemeTransition';

/** A manual clock for the controller's timers. */
function manualClock() {
  let now = 0;
  let queue: { at: number; run: () => void }[] = [];
  return {
    schedule: (run: () => void, ms: number) => {
      queue.push({ at: now + ms, run });
    },
    advanceTo(ms: number) {
      for (;;) {
        const due = queue.filter((q) => q.at <= ms).sort((a, b) => a.at - b.at)[0];
        if (due === undefined) break;
        queue = queue.filter((q) => q !== due);
        now = due.at;
        due.run();
      }
      now = ms;
    },
  };
}

function setup() {
  const clock = manualClock();
  const applied: ThemeName[] = [];
  const controller = createThemeTransitionController({
    activeTheme: () => useThemeStore.getState().name,
    apply: (name) => {
      applied.push(name);
      applyTheme(name);
    },
    schedule: clock.schedule,
    afterDrawn: (run) => clock.schedule(run, 0),
    random: () => 0.5,
  });
  return { clock, applied, controller };
}

const SCREEN = { calm: false, width: 390, height: 844 };

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('theme transition controller (4.4 to 4.7, 4.10, 4.11)', () => {
  test('nightfall: veil from the press, theme and 6 bats at 640 ms, veil gone 800 ms later', () => {
    const { clock, applied, controller } = setup();
    expect(controller.run('spooky', SCREEN)).toBe('started');
    expect(controller.snapshot()).toMatchObject({ changing: true, veils: [{ kind: 'nightfall', phase: 'in' }], flocks: [] });

    clock.advanceTo(639);
    expect(applied).toEqual([]);
    expect(useThemeStore.getState().name).toBe('day');
    expect(controller.snapshot().flocks).toHaveLength(0);
    clock.advanceTo(640);
    expect(applied).toEqual(['spooky']);
    // The bats set off as the veil starts to lift, so they cross the new theme.
    expect(controller.snapshot()).toMatchObject({ changing: false, veils: [{ phase: 'out' }] });
    expect(controller.snapshot().flocks[0].bats).toHaveLength(6);

    clock.advanceTo(1440);
    expect(controller.snapshot().veils).toHaveLength(0);

    // random() = 0.5: every bat waits f(0.35) s and crosses in f(1.75) s, then is removed.
    const { delayMs, durationMs } = controller.snapshot().flocks[0].bats[0].flight;
    clock.advanceTo(640 + delayMs + durationMs - 1);
    expect(controller.snapshot().flocks[0].bats).toHaveLength(6);
    clock.advanceTo(640 + delayMs + durationMs);
    expect(controller.snapshot().flocks).toHaveLength(0);
  });

  test('dawn: no bats, theme at 330 ms', () => {
    useThemeStore.getState().update({ name: 'spooky' });
    const { clock, applied, controller } = setup();
    expect(controller.run('day', SCREEN)).toBe('started');
    expect(controller.snapshot().veils).toMatchObject([{ kind: 'dawn', phase: 'in' }]);
    clock.advanceTo(329);
    expect(applied).toEqual([]);
    clock.advanceTo(330);
    expect(applied).toEqual(['day']);
    expect(controller.snapshot().flocks).toHaveLength(0);
    clock.advanceTo(1130);
    expect(controller.snapshot()).toEqual({ veils: [], flocks: [], changing: false });
  });

  test('presses are ignored until the theme is applied, then accepted again', () => {
    const { clock, applied, controller } = setup();
    controller.run('spooky', SCREEN);
    clock.advanceTo(300);
    expect(controller.run('spooky', SCREEN)).toBe('ignored');
    expect(controller.run('spooky', { ...SCREEN, calm: true })).toBe('ignored');
    expect(controller.snapshot().veils).toHaveLength(1);
    clock.advanceTo(640);
    expect(applied).toEqual(['spooky']);
    expect(controller.run('day', SCREEN)).toBe('started');
  });

  test('under the Motion_Policy the theme applies on the press, with no veil or bats', () => {
    const { applied, controller } = setup();
    expect(controller.run('spooky', { ...SCREEN, calm: true })).toBe('applied');
    expect(applied).toEqual(['spooky']);
    expect(useThemeStore.getState().name).toBe('spooky');
    expect(controller.snapshot()).toEqual({ veils: [], flocks: [], changing: false });
  });

  test('choosing the active theme changes nothing', () => {
    const { applied, controller } = setup();
    expect(controller.run('day', SCREEN)).toBe('unchanged');
    expect(applied).toEqual([]);
    expect(controller.snapshot().veils).toHaveLength(0);
  });
});

function Toggle({ controller }: { controller: ThemeTransitionController }) {
  const { toggle, changing } = useThemeTransition(controller);
  return (
    <Text testID="toggle" onPress={() => toggle()}>
      {String(changing)}
    </Text>
  );
}

describe('ThemeTransitionOverlay and useThemeTransition', () => {
  test('draws the veil and six hidden bats while the transition plays, nothing when idle', async () => {
    const { clock, controller } = setup();
    await render(
      <ThemeProvider>
        <Toggle controller={controller} />
        <ThemeTransitionOverlay controller={controller} />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('theme-transition')).toBeNull();

    await act(async () => {
      expect(controller.run('spooky', SCREEN)).toBe('started');
    });
    expect(screen.getByTestId('toggle')).toHaveTextContent('true');
    const overlay = screen.getByTestId('theme-transition', { includeHiddenElements: true });
    expect(overlay.props.pointerEvents).toBe('none');
    expect(screen.getByTestId('nightfall-veil-nightfall', { includeHiddenElements: true })).toBeTruthy();

    await act(async () => clock.advanceTo(640));
    expect(screen.getAllByTestId('nightfall-bat', { includeHiddenElements: true })).toHaveLength(6);
    expect(screen.queryAllByTestId('nightfall-bat')).toHaveLength(0);

    await act(async () => clock.advanceTo(10_000));
    expect(screen.queryByTestId('theme-transition', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('toggle')).toHaveTextContent('false');
    expect(useThemeStore.getState().name).toBe('spooky');
  });

  test('toggle under the in-app Reduce motion setting applies the other theme at once', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    const { controller } = setup();
    await render(
      <ThemeProvider>
        <Toggle controller={controller} />
        <ThemeTransitionOverlay controller={controller} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByTestId('toggle'));
    expect(useThemeStore.getState().name).toBe('spooky');
    expect(screen.queryByTestId('theme-transition', { includeHiddenElements: true })).toBeNull();
  });
});
