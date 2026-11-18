import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { moon } from '@/engines/spookyArt';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { Candle, WELCOME_CANDLE } from './Candle';
import { CandleGutter, GUTTER_HOLD_MS } from './CandleGutter';
import { smokePose } from './CandleSmoke';
import { radialGeometry } from './cssShapes';
import { gutterPose } from './flick';
import { GoalRing } from './GoalRing';
import { moonglowStep } from './MoonFace';
import { Track } from './Track';

// Outside a navigator every screen counts as focused.
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const HIDDEN = { includeHiddenElements: true } as const;
const flat = (style: unknown): ViewStyle => StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

const spooky = () => useThemeStore.getState().update({ name: 'spooky' });

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('the moon Goal_Ring (68.1)', () => {
  test('after dark the ring is a moon 4 pt wider than the ring, with the count in a tag', async () => {
    spooky();
    await draw(<GoalRing pct={40} label="8/20" accessibilityLabel="8 of 20 pages read today" />);
    expect(screen.getByRole('image', { name: '8 of 20 pages read today' })).toBeTruthy();
    expect(flat(screen.getByTestId('moon', HIDDEN).props.style)).toMatchObject({ top: -2, left: -2, width: 56, height: 56 });
    expect(screen.getByTestId('moon-shadow', HIDDEN).props.d).toBe(moon(0.4, 'x').shadow.d);
    expect(screen.getByText('8/20', HIDDEN)).toBeTruthy();
  });

  test('by day there is no moon', async () => {
    await draw(<GoalRing pct={40} label="8/20" accessibilityLabel="8 of 20" />);
    expect(screen.queryByTestId('moon', HIDDEN)).toBeNull();
  });

  test('`moonglow` swells in ten steps', () => {
    expect(moonglowStep(0.05)).toBe(0);
    expect(moonglowStep(0.15)).toBe(0.1);
    expect(moonglowStep(0.999)).toBe(0.9);
    expect(moonglowStep(1)).toBe(1);
  });
});

describe('the Spooky_Theme Candle (68.6, 70.4)', () => {
  test('melts as a Liquid_Element under its flame, with three puffs of smoke 38 pt above the wax', async () => {
    spooky();
    await draw(<Candle state={{ waxPct: 60, lit: true }} />);
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
    expect(screen.getByTestId('candle-wax', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('candle-flame', HIDDEN)).toBeTruthy();
    expect(screen.getAllByTestId('candle-smoke', HIDDEN)).toHaveLength(3);
    expect(flat(screen.getByTestId('candle-smokes', HIDDEN).props.style).bottom).toBe(90 + 38);
  });

  test('by day, and under the Motion_Policy, no smoke rises', async () => {
    await draw(<Candle state={WELCOME_CANDLE} />);
    expect(screen.queryAllByTestId('candle-smoke', HIDDEN)).toHaveLength(0);
    expect(screen.queryByTestId('liquid-canvas', HIDDEN)).toBeNull();
    await act(async () => {
      spooky();
      useAccessStore.getState().update({ reduceMotion: true });
    });
    await draw(<Candle state={WELCOME_CANDLE} />);
    expect(screen.queryAllByTestId('candle-smoke', HIDDEN)).toHaveLength(0);
  });

  test('a puff rises 78 pt and drifts 14 pt as it grows from 0.8 to 4.6, at its thickest at 15 %', () => {
    expect(smokePose(0)).toEqual({ x: 0, y: -0, scale: 0.8, opacity: 0 });
    expect(smokePose(0.15).opacity).toBeCloseTo(0.5);
    const end = smokePose(0.99999);
    expect(end.x).toBeCloseTo(14, 1);
    expect(end.y).toBeCloseTo(-78, 0);
    expect(end.scale).toBeCloseTo(4.6, 1);
    expect(end.opacity).toBeCloseTo(0, 2);
  });

  test('a touch on its box gutters the flame for 1.7 s after dark', async () => {
    spooky();
    await draw(
      <CandleGutter dim testID="box">
        <Candle state={WELCOME_CANDLE} />
      </CandleGutter>,
    );
    const flame = () => flat(screen.getByTestId('candle-flame', HIDDEN).props.style);
    expect(flame().opacity).toBe(1);
    await fireEvent(screen.getByTestId('box', HIDDEN), 'touchStart');
    // the gutter's loop starts at its first pose
    expect(flame().opacity).toBe(gutterPose(0).opacity);
    expect(flat(screen.getByTestId('box', HIDDEN).props.style).filter).toEqual([{ brightness: 0.8 }]);
    await act(async () => new Promise((done) => setTimeout(done, GUTTER_HOLD_MS + 50)));
    expect(flame().opacity).toBe(1);
  });

  test('by day a touch does not gutter the flame', async () => {
    await draw(
      <CandleGutter dim testID="box">
        <Candle state={WELCOME_CANDLE} />
      </CandleGutter>,
    );
    await fireEvent(screen.getByTestId('box', HIDDEN), 'touchStart');
    expect(flat(screen.getByTestId('candle-flame', HIDDEN).props.style).opacity).toBe(1);
  });

  test('`gutter` runs from scale(.78,.6) rotate(-7deg) at .75 to scale(.9,.72) rotate(6deg) at .95', () => {
    expect(gutterPose(0)).toEqual({ scaleX: 0.78, scaleY: 0.6, rotate: -7, opacity: 0.75 });
    expect(gutterPose(1)).toEqual({ scaleX: 0.9, scaleY: 0.72, rotate: 6, opacity: 0.95 });
  });
});

describe('the blood groove (68.7)', () => {
  test('after dark the groove is a tube of blood drawn by the Liquid_Renderer, with its markers', async () => {
    spooky();
    await draw(<Track fillPct={26} checkpoints={[50]} pins={[]} accessibilityLabel="Race positions" />);
    expect(screen.getByRole('image', { name: 'Race positions' })).toBeTruthy();
    expect(flat(screen.getByTestId('groove-blood', HIDDEN).props.style)).toMatchObject({ width: '26%', height: 8, left: 3, top: 3 });
    expect(screen.getByTestId('blood-glint', HIDDEN)).toBeTruthy();
    expect(screen.getAllByTestId('track-checkpoint', HIDDEN)).toHaveLength(1);
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
    expect(screen.queryByTestId('bar-glass', HIDDEN)).toBeNull();
  });
});

describe('radial gradient sizes', () => {
  test('`130% 100%` sizes an ellipse against the box', () => {
    const g = radialGeometry(
      { kind: 'radial', repeating: false, shape: 'ellipse', extent: '130% 100%', at: '50% 35%', stops: [] },
      200,
      100,
    );
    expect(g).toMatchObject({ cx: 100, cy: 35, rx: 260, ry: 100 });
  });
});
