import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { runFrom } from '@/components/liquid/BloodColumn';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens, spookyTokens } from '@/theme/tokens';

import { Button } from './Button';
import { eyeOffset, glanceTick, lookPoint, noteTouch, resetEyeLook } from './eyeLook';
import { eyeReach } from './EyeThumb';
import { ProgressBar } from './ProgressBar';
import { StepBar } from './StepBar';
import { Switch } from './Switch';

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
  resetEyeLook();
});

describe('eye switches (68.2)', () => {
  test('the pupil turns up to 3.2 pt toward the point, all of it from 120 pt away', () => {
    expect(eyeOffset(240, 0)).toEqual([3.2, 0]);
    expect(eyeOffset(0, -60)).toEqual([0, -1.6]);
    expect(eyeOffset(90, 120)).toEqual([1.9, 2.6]);
    expect(eyeOffset(0, 0)).toEqual([0, 0]);
  });

  test('turning the rings scales them to the moved centre’s farthest corner', () => {
    expect(eyeReach(20, 0, 0)).toBeCloseTo(Math.hypot(10, 10));
    expect(eyeReach(20, -3.2, 0)).toBeCloseTo(Math.hypot(13.2, 10));
  });

  test('the eyes look at a touch, then glance on their own 3.5 s later and every 5 to 14 s', () => {
    noteTouch(10, 20, 1000);
    expect(lookPoint().get()).toEqual({ x: 10, y: 20, n: 1 });
    const half = () => 0.5;
    expect(glanceTick(4500, 400, 800, half)).toBe(false);
    expect(glanceTick(4501, 400, 800, half)).toBe(true);
    expect(lookPoint().get()).toEqual({ x: 200, y: 400, n: 2 });
    // the next glance: 4501 + 5000 + 0.5 × 9000
    expect(glanceTick(14001, 400, 800, half)).toBe(false);
    expect(glanceTick(14002, 400, 800, half)).toBe(true);
  });

  test('after dark a switch is an eye, shut when off and open when on', async () => {
    spooky();
    function Focus() {
      const [on, setOn] = useState(false);
      return <Switch label="Line focus" value={on} onChange={setOn} />;
    }
    await draw(<Focus />);
    const control = screen.getByRole('switch', { name: 'Line focus' });
    expect(flat(screen.getByTestId('eye-lid', HIDDEN).props.style).opacity).toBe(1);
    expect(flat(screen.getByTestId('eye-open', HIDDEN).props.style).opacity).toBe(0);
    expect(screen.getByTestId('eye-iris', HIDDEN)).toBeTruthy();
    await fireEvent.press(control);
    expect(screen.getByRole('switch', { name: 'Line focus' }).props.accessibilityState).toMatchObject({ checked: true });
  });

  test('an eye that is on starts open', async () => {
    spooky();
    await draw(<Switch label="Read aloud" value onChange={() => {}} />);
    expect(flat(screen.getByTestId('eye-lid', HIDDEN).props.style).opacity).toBe(0);
    expect(flat(screen.getByTestId('eye-open', HIDDEN).props.style).opacity).toBe(1);
  });

  test('by day a switch has no eye', async () => {
    await draw(<Switch label="Line focus" value onChange={() => {}} />);
    expect(screen.queryByTestId('eye-lid', HIDDEN)).toBeNull();
  });
});

describe('blood buttons (68.3)', () => {
  test('after dark a coal button is a Liquid_Element in blood with #f5e8d5 text, and still presses', async () => {
    spooky();
    const onPress = jest.fn();
    await draw(<Button variant="coal" label="Start reading" onPress={onPress} />);
    expect(screen.getByTestId('blood-face', HIDDEN)).toBeTruthy();
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
    expect(screen.getByText('Start reading')).toHaveStyle({ color: '#f5e8d5' });
    expect(spookyTokens.gradient.btnCoal).toContainEqual(
      expect.objectContaining({ stops: [expect.objectContaining({ colour: '#8f2018' }), expect.objectContaining({ colour: '#57110c' })] }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Start reading' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('a small coal button bleeds too; cream buttons and day buttons do not', async () => {
    spooky();
    await draw(
      <>
        <Button size="small" variant="coal" label="Ask to swap" />
        <Button variant="cream" label="Keep reading" />
      </>,
    );
    expect(screen.getAllByTestId('blood-face', HIDDEN)).toHaveLength(1);
    await act(async () => useThemeStore.getState().update({ name: 'day' }));
    expect(screen.queryByTestId('blood-face', HIDDEN)).toBeNull();
  });
});

describe('ProgressBar (68.7, 68.8, 71.4)', () => {
  test('by day an 8 pt bar filled to its share, one image to screen readers', async () => {
    await draw(<ProgressBar pct={26} accessibilityLabel="26 percent read" testID="bar" />);
    expect(screen.getByRole('image', { name: '26 percent read' })).toBeTruthy();
    expect(flat(screen.getByTestId('bar').props.style)).toMatchObject({ height: dayTokens.size.barHeight, overflow: 'hidden' });
    expect(flat(screen.getByTestId('bar-fill', HIDDEN).props.style).width).toBe('26%');
  });

  test('after dark an 11 pt glass tube of blood, drawn by the Liquid_Renderer', async () => {
    spooky();
    await draw(<ProgressBar pct={40} size="quest" />);
    expect(spookyTokens.size.questBarHeight).toBe(11);
    expect(flat(screen.getByTestId('bar-blood', HIDDEN).props.style)).toMatchObject({ width: '40%', height: 11 });
    expect(screen.getByTestId('blood-glint', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('bar-glass', HIDDEN)).toBeTruthy();
    expect(screen.getAllByTestId('liquid-canvas', HIDDEN)).toHaveLength(1);
  });

  test('an empty column has no blood and no glint', async () => {
    spooky();
    await draw(<ProgressBar pct={0} size="quest" />);
    expect(screen.queryByTestId('bar-blood', HIDDEN)).toBeNull();
  });

  test('the blood runs in from empty, and grows from where it stood', () => {
    expect(runFrom(0, 40)).toBe(0);
    expect(runFrom(20, 40)).toBe(0.5);
    expect(runFrom(40, 20)).toBe(1);
    expect(runFrom(0, 0)).toBe(1);
  });

  test('the sign-up step bar is a progress bar labelled with its step', async () => {
    await draw(<StepBar step={2} total={6} accessibilityLabel="Step 2 of 6" />);
    expect(screen.getByRole('image', { name: 'Step 2 of 6' })).toBeTruthy();
    expect(flat(screen.getByTestId('bar-fill', HIDDEN).props.style).width).toBe('33%');
  });
});
