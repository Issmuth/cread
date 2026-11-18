import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { useUiStore } from '@/state/ui';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens, spookyTokens } from '@/theme/tokens';

import { Avatar } from './Avatar';
import { Candle, WELCOME_CANDLE } from './Candle';
import { Face } from './Face';
import { GoalRing } from './GoalRing';
import { LibraryCard } from './LibraryCard';
import { RuledArea } from './Ruled';
import { Stamp } from './Stamp';
import { Track } from './Track';
import { CANDLE_REFRESH_MS, useCandleState } from './useCandleState';
import { THUMP_OPEN_DELAY_MS } from './useStampThump';
import { WaxSeal } from './WaxSeal';

// Outside a navigator every screen counts as focused.
jest.mock('expo-router', () => ({ useIsFocused: () => true }));
// Jest cannot resolve Metro's density-suffixed images (`x.png` → `x@2x.png`); each seal image stands
// in as its place in the index, so the test can tell which one was drawn.
jest.mock('./generated/sealImages', () => {
  const actual = jest.requireActual<typeof import('./generated/sealImages')>('./generated/sealImages');
  const images = Object.fromEntries(Object.keys(actual.SEAL_IMAGES).map((key, i) => [key, () => 1000 + i]));
  return { ...actual, SEAL_IMAGES: images };
});

const { SEAL_IMAGES: REAL_KEYS } = jest.requireActual<typeof import('./generated/sealImages')>('./generated/sealImages');
const imageOf = (key: string) => 1000 + Object.keys(REAL_KEYS).indexOf(key);
const HIDDEN = { includeHiddenElements: true };
const flat = (style: unknown) => StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};
const firstChildStyle = (testID: string) => {
  const child = screen.getByTestId(testID, HIDDEN).children[0];
  if (child === undefined || typeof child === 'string') throw new Error(` has no element child`);
  return flat(child.props.style);
};

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  useUiStore.getState().reset();
});

describe('Stamp (11.3, 11.6, 11.7, 11.9)', () => {
  test.each([
    ['red', {}, -3, 'stampColor', 2],
    ['blue', { ink: 'blue' as const }, 2, 'stampBlueColor', 2],
    ['big', { big: true }, -7, 'stampColor', 3],
  ] as const)('a %s stamp has its rotation, ink and border', async (_, props, rotate, ink, border) => {
    await draw(<Stamp text="Returned" {...props} testID="stamp" />);
    const face = firstChildStyle('stamp');
    expect(face.transform).toEqual([{ rotate: `${rotate}deg` }]);
    expect(face.borderWidth).toBe(border);
    expect(face.borderColor).toBe(dayTokens.colour[ink]);
    expect(face.opacity).toBe(0.88);
    expect(screen.getByText('Returned')).toHaveStyle({ textTransform: 'uppercase', color: dayTokens.colour[ink] });
  });

  test('a blue stamp in a list row takes the night blue under the Spooky_Theme', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<Stamp text="Friend" ink="blue" inRow />);
    expect(screen.getByText('Friend')).toHaveStyle({ color: spookyTokens.colour.rowStampBlueColor });
    expect(spookyTokens.colour.rowStampBlueColor).not.toBe(spookyTokens.colour.stampBlueColor);
  });

  test('the thump waits 2.3 s, then runs 340 ms', async () => {
    const delay = jest.spyOn(Reanimated, 'withDelay');
    const timing = jest.spyOn(Reanimated, 'withTiming');
    await draw(<Stamp big text="Agreed" thump={{ trigger: 'Agreed', delayMs: THUMP_OPEN_DELAY_MS }} />);
    expect(delay).toHaveBeenCalledWith(2300, expect.anything());
    expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 340 }));
    delay.mockRestore();
    timing.mockRestore();
  });

  test('under the Motion_Policy the stamp is at rest with no thump', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    const delay = jest.spyOn(Reanimated, 'withDelay');
    await draw(<Stamp big text="Exchanged" thump={{ trigger: 'Exchanged', delayMs: 0 }} testID="stamp" />);
    expect(delay).not.toHaveBeenCalled();
    const thumping = firstChildStyle('stamp');
    expect(thumping).toMatchObject({ opacity: 0.88, transform: [{ scale: 1 }] });
    delay.mockRestore();
  });
});

describe('LibraryCard and ruled area (11.1, 11.2, 11.8)', () => {
  test('draws the head as a header and rotates the finished card', async () => {
    await draw(
      <LibraryCard head="CREAD READING ROOM" tilt="finished" testID="card">
        <Text>body</Text>
      </LibraryCard>,
    );
    expect(screen.getByRole('header', { name: 'CREAD READING ROOM' })).toBeTruthy();
    const card = flat(screen.getByTestId('card').props.style);
    expect(card).toMatchObject({ backgroundColor: '#efe2c8', borderRadius: 8, paddingTop: 14, transform: [{ rotate: '-1.2deg' }] });
    expect(card.filter).toBeUndefined();
  });

  test('the Spooky_Theme draws the card through sepia .3 and brightness .86', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<LibraryCard testID="card" />);
    expect(flat(screen.getByTestId('card').props.style).filter).toEqual([{ sepia: 0.3 }, { brightness: 0.86 }]);
  });

  test('a ruled area draws one line per 28 pt row of its height', async () => {
    await draw(
      <RuledArea testID="ruled">
        <Text>entry</Text>
      </RuledArea>,
    );
    await fireEvent(screen.getByTestId('ruled'), 'layout', { nativeEvent: { layout: { height: 84, width: 300 } } });
    const lines = screen.getAllByTestId('ruled-line', HIDDEN);
    expect(lines.map((l) => flat(l.props.style).top)).toEqual([27, 55, 83]);
  });
});

describe('WaxSeal (11.4, 11.5)', () => {
  test('a pressed seal draws its lit image at 1.7 times the box, variant by position', async () => {
    await draw(<WaxSeal emblem="fire-simple" tone="gold" pressed size="sm" position={6} testID="seal" />);
    const image = screen.getByTestId('seal-image', HIDDEN);
    expect(image.props.source).toBe(imageOf('fire-simple-gold-2-sm'));
    expect(flat(image.props.style)).toMatchObject({ width: 46 * 1.7, left: (46 - 46 * 1.7) / 2 });
    expect(flat(screen.getByTestId('seal', HIDDEN).props.style)).toMatchObject({ width: 46, height: 46 });
  });

  test('an unearned seal is unpressed: no image, faint fill and emblem', async () => {
    await draw(<WaxSeal emblem="bell" tone="red" pressed={false} accessibilityLabel="Night owl, not yet earned" testID="seal" />);
    expect(screen.queryByTestId('seal-image', HIDDEN)).toBeNull();
    const seal = screen.getByRole('image', { name: 'Night owl, not yet earned' });
    expect(flat(seal.props.style)).toMatchObject({
      width: 60,
      backgroundColor: dayTokens.colour.sealOffBackground,
      boxShadow: dayTokens.shadow.sealOff.filter((layer) => !layer.inset),
    });
    // the blurred inset layers lie on a layer of their own (InsetShadow.tsx)
    expect(flat(screen.getByTestId('seal-inset', HIDDEN).props.style).boxShadow).toEqual(
      dayTokens.shadow.sealOff.filter((layer) => layer.inset),
    );
  });
});

describe('Candle (12.1, 12.2, 12.4, 12.5, 12.6, 12.7)', () => {
  test('wax height, wick and flame follow the state', async () => {
    await draw(<Candle state={{ waxPct: 60, lit: true }} dish testID="candle" />);
    expect(flat(screen.getByTestId('candle-wax', HIDDEN).props.style).height).toBe(90);
    expect(screen.getByTestId('candle-wick', HIDDEN)).toBeTruthy();
    expect(flat(screen.getByTestId('candle-flame', HIDDEN).props.style).bottom).toBe(96);
    expect(screen.getByTestId('candle-dish', HIDDEN)).toBeTruthy();
  });

  test('the lapsed candle is 34 % of 112 pt with no flame; the Welcome candle has no dish', async () => {
    await draw(<Candle state={{ waxPct: 34, lit: false }} short />);
    expect(flat(screen.getByTestId('candle-wax', HIDDEN).props.style).height).toBeCloseTo(38.08);
    expect(screen.queryByTestId('candle-flame', HIDDEN)).toBeNull();
    await draw(<Candle state={WELCOME_CANDLE} />);
    expect(screen.queryByTestId('candle-dish', HIDDEN)).toBeNull();
  });

  test('the flame flicks, and stands upright under the Motion_Policy', async () => {
    await draw(<Candle state={WELCOME_CANDLE} />);
    expect(flat(screen.getByTestId('candle-flame', HIDDEN).props.style).transform).toContainEqual({ rotate: '-1deg' });
    await act(async () => useAccessStore.getState().update({ reduceMotion: true }));
    await draw(<Candle state={WELCOME_CANDLE} />);
    expect(flat(screen.getByTestId('candle-flame', HIDDEN).props.style).transform).toEqual([
      { scaleX: 1 },
      { scaleY: 1 },
      { rotate: '0deg' },
    ]);
  });

  test('useCandleState recomputes from the clock every 60 s', async () => {
    const interval = jest.spyOn(global, 'setInterval');
    let at = new Date(2025, 9, 20, 12, 0).getTime();
    const now = () => at;
    const { result } = await renderHook(() => useCandleState({ current: 3, litToday: false }, now));
    expect(result.current).toEqual({ waxPct: 50, lit: true });
    const call = interval.mock.calls.find(([, ms]) => ms === CANDLE_REFRESH_MS);
    expect(call).toBeDefined();
    at = new Date(2025, 9, 20, 18, 0).getTime();
    await act(async () => (call![0] as () => void)());
    expect(result.current).toEqual({ waxPct: 25, lit: true });
    interval.mockRestore();
  });
});

describe('Track (27.11, 22.10)', () => {
  test('fills to the User, centres each pin at its share and draws the User last', async () => {
    await draw(
      <Track
        fillPct={26}
        checkpoints={[28, 50, 75]}
        accessibilityLabel="Race positions"
        pins={[
          { key: 'me', at: 26.5, me: true, picture: { kind: 'face', choice: { kind: 'colour', colour: 'moss' } } },
          { key: 'm', at: 5.5, picture: { kind: 'letter', letter: 'M' } },
          { key: 'iris', at: 37, picture: { kind: 'photo', source: 1 } },
        ]}
      />,
    );
    expect(screen.getByRole('image', { name: 'Race positions' })).toBeTruthy();
    expect(flat(screen.getByTestId('track-fill', HIDDEN).props.style).width).toBe('26%');
    expect(screen.getAllByTestId('track-checkpoint', HIDDEN).map((c) => flat(c.props.style).left)).toEqual(['28%', '50%', '75%']);
    const others = screen.getAllByTestId('track-pin', HIDDEN).map((p) => flat(p.props.style).left);
    expect(others).toEqual(['5.5%', '37%']);
    const me = flat(screen.getByTestId('track-pin-me', HIDDEN).props.style);
    expect(me).toMatchObject({ left: '26.5%', borderColor: dayTokens.colour.pinMeBorderColor, zIndex: 2 });
  });
});

describe('GoalRing', () => {
  test('is an image with its label and an ember sector for the share read', async () => {
    await draw(<GoalRing pct={40} label="8/20" accessibilityLabel="8 of 20 pages read today" />);
    expect(screen.getByRole('image', { name: '8 of 20 pages read today' })).toBeTruthy();
    expect(screen.getByTestId('ring-sector', HIDDEN).props.fill).toBeDefined();
    expect(screen.getByText('8/20', HIDDEN)).toBeTruthy();
  });

  test('draws no sector at 0 %, and the spooky ring moves its label to a tag', async () => {
    await draw(<GoalRing pct={0} label="0/20" accessibilityLabel="0 of 20" />);
    expect(screen.queryByTestId('ring-sector', HIDDEN)).toBeNull();
    await act(async () => useThemeStore.getState().update({ name: 'spooky' }));
    await draw(<GoalRing pct={40} label="8/20" accessibilityLabel="8 of 20" />);
    expect(screen.queryByTestId('ring-sector', HIDDEN)).toBeNull();
    expect(flat(screen.getByTestId('ring-tag', HIDDEN).props.style)).toMatchObject({ position: 'absolute', right: -12, bottom: -7 });
    // grows with the text size from the 19 pt of spooky.css:131 (73.2)
    expect(flat(screen.getByTestId('ring-label', HIDDEN).props.style)).toMatchObject({ minHeight: 19 });
  });
});

describe('Face and Avatar (22.10)', () => {
  test('a face colour is a circle in that colour with two cream eyes', async () => {
    await draw(<Face choice={{ kind: 'colour', colour: 'oxblood' }} size={100} testID="face" />);
    expect(flat(screen.getByTestId('face', HIDDEN).props.style).backgroundColor).toBe('#7c2416');
    const eyes = screen.getAllByTestId('face-eye', HIDDEN).map((e) => flat(e.props.style));
    expect(eyes[0]).toMatchObject({ top: 40, width: 13, left: 30, backgroundColor: dayTokens.colour.faceBeforeBackground });
    expect(eyes[1]).toMatchObject({ top: 40, width: 13, right: 30 });
  });

  test('the Photo_Face draws the Kept_Photo with no eyes, filtered at night', async () => {
    useUiStore.getState().update({ keptPhotoPath: 'file:///kept.jpg' });
    await draw(<Face choice={{ kind: 'photo' }} size={36} testID="face" />);
    expect(screen.getByTestId('face-photo', HIDDEN).props.source).toEqual({ uri: 'file:///kept.jpg' });
    expect(screen.queryByTestId('face-eye', HIDDEN)).toBeNull();
    await act(async () => useThemeStore.getState().update({ name: 'spooky' }));
    await draw(<Face choice={{ kind: 'photo' }} size={36} testID="face" />);
    expect(flat(screen.getByTestId('face', HIDDEN).props.style).filter).toEqual([{ sepia: 0.8 }, { contrast: 1.12 }, { brightness: 0.88 }]);
  });

  test('the Photo_Face with no Kept_Photo draws Coal', async () => {
    await draw(<Face choice={{ kind: 'photo' }} size={36} testID="face" />);
    expect(flat(screen.getByTestId('face', HIDDEN).props.style).backgroundColor).toBe(dayTokens.colour.facesButtonFcCoal);
  });

  test('an avatar is hidden from screen readers unless it is given a label', async () => {
    await draw(<Avatar picture={{ kind: 'letter', letter: 'M', tone: 'q' }} testID="av" />);
    expect(screen.queryByRole('image')).toBeNull();
    expect(flat(screen.getByTestId('av', HIDDEN).props.style).backgroundColor).toBe(dayTokens.colour.avQBackground);
    await draw(<Avatar picture={{ kind: 'letter', letter: 'M' }} big accessibilityLabel="Marlow_reads" />);
    expect(flat(screen.getByRole('image', { name: 'Marlow_reads' }).props.style)).toMatchObject({ width: 64, height: 64 });
  });
});
