import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens, spookyTokens } from '@/theme/tokens';

import { backgroundStyle } from './background';
import { Button } from './Button';
import { PasswordField } from './PasswordField';
import { Segmented, type SegmentOption } from './Segmented';
import { stepFill } from './StepBar';
import { Stepper, stepValue } from './Stepper';
import { Switch } from './Switch';
import { ToggleRow } from './ToggleRow';
import { buttonTextStyle, controlSizes } from './useControlSizes';
import { hitSlopFor } from './useHitSlop';

// A spooky coal button is a Liquid_Element, which runs only on a focused screen; outside a
// navigator every screen counts as focused.
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

interface Json {
  readonly props: Record<string, unknown>;
  readonly children: readonly (Json | string)[] | null;
}

function hostNodes(tree: unknown): Json[] {
  if (tree === null || tree === undefined) return [];
  const list = (Array.isArray(tree) ? tree : [tree]) as Json[];
  return list.flatMap((n) => [n, ...hostNodes((n.children ?? []).filter((c): c is Json => typeof c !== 'string'))]);
}

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('Button (9.2, 9.3, 9.8, 9.9, 73.1)', () => {
  test('a press runs the action', async () => {
    const onPress = jest.fn();
    await draw(<Button variant="coal" label="Start reading" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Start reading' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['unavailable', { unavailable: true }],
    ['disabled', { disabled: true }],
  ] as const)('an %s button ignores presses and reports itself disabled', async (_, state) => {
    const onPress = jest.fn();
    await draw(<Button variant="cream" label="Stamp my card" onPress={onPress} {...state} />);
    const button = screen.getByRole('button', { name: 'Stamp my card' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('an unavailable button is dimmed to saturation 0.5 and brightness 0.85', async () => {
    await draw(<Button variant="coal" label="Stamp my card" unavailable />);
    const filters = hostNodes(screen.toJSON())
      .map((node) => StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>)?.filter)
      .filter((filter) => filter !== undefined);
    expect(filters).toEqual([[{ saturate: 0.5 }, { brightness: 0.85 }]]);
  });

  test('larger buttons: 60 pt full buttons, 50 pt small buttons with 18 pt sides, 50 pt icon buttons', () => {
    expect(controlSizes(dayTokens, true)).toEqual({
      btnMinHeight: 60,
      btnSmMinHeight: 50,
      btnSmPaddingHorizontal: 18,
      iconBtn: 50,
    });
    expect(controlSizes(dayTokens, false)).toEqual({
      btnMinHeight: 52,
      btnSmMinHeight: 44,
      btnSmPaddingHorizontal: 14,
      iconBtn: 44,
    });
  });

  test('text style follows the cascade of .btn, .twin2 .btn, .big .btn and .spooky', () => {
    expect(buttonTextStyle('day', false, false)).toBe('btn');
    expect(buttonTextStyle('day', true, false)).toBe('bigBtn');
    expect(buttonTextStyle('day', true, true)).toBe('bigBtn');
    expect(buttonTextStyle('day', false, true)).toBe('twin2Btn');
    expect(buttonTextStyle('spooky', true, true)).toBe('twin2Btn');
    expect(dayTokens.text.bigBtn.fontSize).toBe(16);
  });
});

describe('Switch and ToggleRow (9.11, 72.2)', () => {
  function Pair() {
    const [focus, setFocus] = useState(true);
    const [aloud, setAloud] = useState(false);
    return (
      <>
        <Switch label="Line focus" value={focus} onChange={setFocus} />
        <ToggleRow label="Read aloud" value={aloud} onChange={setAloud} />
      </>
    );
  }

  test('pressing flips only the pressed control', async () => {
    await draw(<Pair />);
    const focus = screen.getByRole('switch', { name: 'Line focus' });
    const aloud = screen.getByRole('switch', { name: 'Read aloud' });
    expect(focus).toBeChecked();
    expect(aloud).not.toBeChecked();
    await fireEvent.press(aloud);
    expect(screen.getByRole('switch', { name: 'Read aloud' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Line focus' })).toBeChecked();
    await fireEvent.press(screen.getByRole('switch', { name: 'Line focus' }));
    expect(screen.getByRole('switch', { name: 'Line focus' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Read aloud' })).toBeChecked();
  });
});

describe('Segmented (9.4, 9.7)', () => {
  const SPACING: readonly SegmentOption<'tight' | 'normal' | 'wide'>[] = [
    { value: 'tight', label: 'Tight' },
    { value: 'normal', label: 'Normal' },
    { value: 'wide', label: 'Wide' },
  ];

  function Spacing() {
    const [value, setValue] = useState<'tight' | 'normal' | 'wide'>('normal');
    return <Segmented options={SPACING} value={value} onChange={setValue} accessibilityLabel="Spacing" />;
  }

  const selected = () =>
    SPACING.filter((o) => screen.getByRole('button', { name: o.label }).props.accessibilityState?.selected === true).map(
      (o) => o.value,
    );

  test('exactly one segment is selected after each press, also when pressing the selected one', async () => {
    await draw(<Spacing />);
    expect(selected()).toEqual(['normal']);
    await fireEvent.press(screen.getByRole('button', { name: 'Wide' }));
    expect(selected()).toEqual(['wide']);
    await fireEvent.press(screen.getByRole('button', { name: 'Wide' }));
    expect(selected()).toEqual(['wide']);
    await fireEvent.press(screen.getByRole('button', { name: 'Tight' }));
    expect(selected()).toEqual(['tight']);
  });

  test('the 38 pt segments get 3 pt more touch area above and below', async () => {
    await draw(<Spacing />);
    expect(screen.getByRole('button', { name: 'Tight' }).props.hitSlop).toEqual({ top: 3, bottom: 3, left: 0, right: 0 });
  });
});

describe('hitSlopFor (9.7)', () => {
  test('extends a smaller drawing equally on each side to 44 pt, and leaves a larger one alone', () => {
    expect(hitSlopFor({ width: 34, height: 38 })).toEqual({ top: 3, bottom: 3, left: 5, right: 5 });
    expect(hitSlopFor({ width: 50, height: 52 })).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(hitSlopFor({})).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });
});

describe('Stepper', () => {
  test('stepValue clamps to the bounds', () => {
    expect(stepValue(19, 1, 15, 26)).toBe(20);
    expect(stepValue(26, 1, 15, 26)).toBe(26);
    expect(stepValue(15, -1, 15, 26)).toBe(15);
  });

  test('a press moves the value by one step and stops at the bounds', async () => {
    function Size() {
      const [size, setSize] = useState(25);
      return (
        <Stepper
          testID="size"
          value={size}
          min={15}
          max={26}
          onChange={setSize}
          display={String(size)}
          decreaseLabel="Smaller text"
          increaseLabel="Larger text"
        />
      );
    }
    await draw(<Size />);
    const larger = () => screen.getByRole('button', { name: 'Larger text' });
    await fireEvent.press(larger());
    expect(screen.getByText('26')).toBeOnTheScreen();
    await fireEvent.press(larger());
    expect(screen.getByText('26')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Smaller text' }));
    expect(screen.getByText('25')).toBeOnTheScreen();
  });
});

describe('PasswordField (9.5, 9.10)', () => {
  test('shows and hides the password with the text unchanged, switching icon label', async () => {
    await draw(<PasswordField label="Password" defaultValue="ravenquill9" showLabel="Show password" hideLabel="Hide password" />);
    const input = () => screen.getByLabelText('Password');
    expect(input().props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(input().props.secureTextEntry).toBe(false);
    expect(input().props.defaultValue).toBe('ravenquill9');
    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(input().props.secureTextEntry).toBe(true);
    expect(screen.getByRole('button', { name: 'Show password' })).toBeOnTheScreen();
  });
});

describe('token helpers', () => {
  test('backgroundStyle turns gradient tokens into React Native background styles', () => {
    expect(backgroundStyle(dayTokens.gradient.btnCream)).toEqual({
      backgroundImage: 'linear-gradient(180deg, #f4e9d5, #dccdb3)',
    });
    expect(backgroundStyle(spookyTokens.gradient.btnCoal)).toEqual({
      backgroundImage: 'linear-gradient(180deg, #8f2018, #57110c)',
    });
    expect(backgroundStyle(dayTokens.gradient.switchIAfter)).toEqual({ backgroundColor: dayTokens.colour.cream2 });
    expect(backgroundStyle(spookyTokens.gradient.switchCheckedIAfter).backgroundImage).toBe(
      'radial-gradient(circle at 50% 50%, #050303 0%, #050303 16%, #a3170f 17%, #a3170f 30%, #5a0906 31%, #5a0906 37%, #f3ead7 38%, #f3ead7 100%)',
    );
  });

  test('stepFill matches the Prototype widths of the six sign-up steps', () => {
    expect([1, 2, 3, 4, 5, 6].map((i) => stepFill(i, 6))).toEqual(['17%', '33%', '50%', '67%', '83%', '100%']);
  });

  test('the theme switch re-renders a button in the Spooky_Theme colours', async () => {
    await draw(<Button variant="coal" label="Start reading" />);
    expect(screen.getByText('Start reading')).toHaveStyle({ color: dayTokens.colour.btnCoalColor });
    await act(async () => {
      useThemeStore.getState().update({ name: 'spooky' });
    });
    expect(screen.getByText('Start reading')).toHaveStyle({ color: spookyTokens.colour.btnCoalColor });
  });
});
