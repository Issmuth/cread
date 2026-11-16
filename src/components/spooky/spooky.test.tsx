import { act, render, renderHook, screen } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { Dimensions, StyleSheet, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

import { CreadScreen } from '@/components/frame';
import { isForeground } from '@/device/appActive';
import { spookyScene } from '@/engines/spookyScene';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { spookyTokens } from '@/theme/tokens';

import { dustPlan } from './dustGeometry';
import { useSpookyLayer } from './SpookyLayer';
import { glintingDew, steadyDew } from './webPictures';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// Outside a navigator every screen counts as focused.
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const HIDDEN = { includeHiddenElements: true } as const;
const flat = (style: unknown): ViewStyle => StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};
const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider>{children}</ThemeProvider>;

async function draw(ui: ReactElement) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

const touch = (pageX: number, pageY: number) => ({ nativeEvent: { pageX, pageY } }) as unknown as GestureResponderEvent;

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('Spooky_Layer in the screen frame (66.1, 66.2, 66.3, 66.6, 66.9)', () => {
  test('by day nothing of it is drawn', async () => {
    await draw(<CreadScreen spooky="today" />);
    expect(screen.queryByTestId('frame-webs', HIDDEN)).toBeNull();
    expect(screen.queryByTestId('frame-haunt', HIDDEN)).toBeNull();
  });

  test('after dark the webs sit behind the content and the haunt in front, hidden and never touched', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen spooky="today" />);
    for (const [slot, layer] of [
      ['frame-webs', 'spooky-webs'],
      ['frame-haunt', 'spooky-haunt'],
    ] as const) {
      expect(screen.getByTestId(slot, HIDDEN).props.pointerEvents).toBe('none');
      const node = screen.getByTestId(layer, HIDDEN);
      expect(node.props.pointerEvents).toBe('none');
      expect(node.props.accessibilityElementsHidden).toBe(true);
      expect(node.props.importantForAccessibility).toBe('no-hide-descendants');
    }
    expect(flat(screen.getByTestId('frame-haunt', HIDDEN).props.style).zIndex).toBe(9);
    expect(screen.getByTestId('spooky-fog', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('spooky-light', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('spooky-dust', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('spooky-web-main', HIDDEN)).toBeTruthy();
    expect(flat(screen.getByTestId('frame-vignette', HIDDEN).props.style).boxShadow).toEqual(spookyTokens.shadow.phone);
  });

  test('the near fog only: one layer, one tile wider than the screen, at 0.42 over the bottom 48 %', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen spooky="library" />);
    expect(screen.getAllByTestId('spooky-fog', HIDDEN)).toHaveLength(1);
    expect(flat(screen.getByTestId('spooky-fog', HIDDEN).props.style)).toMatchObject({
      left: -900,
      right: 0,
      bottom: 0,
      height: '48%',
      opacity: 0.42,
    });
  });

  test('the reading pages keep one corner web and the dust, with no fog or light', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    for (const id of ['reader', 'aids'] as const) {
      await draw(<CreadScreen spooky={id} layout={id} />);
      expect(screen.getByTestId('spooky-web-main', HIDDEN)).toBeTruthy();
      expect(screen.queryByTestId('spooky-web-second', HIDDEN)).toBeNull();
      expect(screen.queryByTestId('spooky-drape', HIDDEN)).toBeNull();
      expect(screen.queryByTestId('spooky-fog', HIDDEN)).toBeNull();
      expect(screen.queryByTestId('spooky-light', HIDDEN)).toBeNull();
      expect(screen.getByTestId('spooky-dust', HIDDEN)).toBeTruthy();
    }
  });

  test('a screen draws the second web and the drape its seed deals', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    for (const id of ['welcome', 'today', 'library', 'shelf', 'settings'] as const) {
      const scene = spookyScene(id, Dimensions.get('window').width);
      await draw(<CreadScreen spooky={id} />);
      expect(screen.queryByTestId('spooky-web-second', HIDDEN) !== null).toBe(scene.second !== null);
      expect(screen.queryByTestId('spooky-drape', HIDDEN) !== null).toBe(scene.drape !== null);
    }
  });
});

describe('Spooky_Layer touches and motion (66.5, 66.7, 66.8)', () => {
  const tremblesOf = (webs: ReactNode) => (webs as ReactElement<{ trembles: readonly number[] }>).props.trembles;

  test('a touch near a web shakes it, at most once every 1.4 s', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    const { result } = await renderHook(() => useSpookyLayer('welcome'), { wrapper });
    const { scene } = (result.current.webs as ReactElement<{ scene: ReturnType<typeof spookyScene> }>).props;
    const S = scene.main.size;
    const [cx, cy] = [scene.main.left ? S / 2 : scene.width - S / 2, S / 2];
    await act(async () => result.current.onTouchStart?.(touch(cx, cy)));
    expect(tremblesOf(result.current.webs)[0]).toBe(1);
    await act(async () => result.current.onTouchStart?.(touch(cx, cy)));
    expect(tremblesOf(result.current.webs)[0]).toBe(1);
    jest.setSystemTime(Date.now() + 1401);
    await act(async () => result.current.onTouchStart?.(touch(cx, cy)));
    expect(tremblesOf(result.current.webs)[0]).toBe(2);
    jest.setSystemTime(Date.now() + 1401);
    await act(async () => result.current.onTouchStart?.(touch(cx, cy + 0.43 * S)));
    expect(tremblesOf(result.current.webs)[0]).toBe(2);
  });

  test('under the Motion_Policy nothing moves and a touch shakes nothing', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    useAccessStore.getState().update({ reduceMotion: true });
    const { result } = await renderHook(() => useSpookyLayer('welcome'), { wrapper });
    const webs = result.current.webs as ReactElement<{ live: boolean; scene: ReturnType<typeof spookyScene> }>;
    expect(webs.props.live).toBe(false);
    const S = webs.props.scene.main.size;
    await act(async () => result.current.onTouchStart?.(touch(S / 2, S / 2)));
    expect(tremblesOf(result.current.webs)).toEqual([0, 0]);
  });

  test('the layer pauses while the app is in the background', () => {
    expect(isForeground('active')).toBe(true);
    expect(isForeground(null)).toBe(true);
    expect(isForeground('background')).toBe(false);
    expect(isForeground('inactive')).toBe(false);
  });
});

describe('Spooky_Layer drawing plans (66.10, 66.11)', () => {
  test('the odd dew drops glint; the even ones hold', () => {
    const dew = [1, 2, 3, 4, 5].map((n) => ({ cx: n, cy: n, r: 1 }));
    expect(glintingDew(dew).map((d) => d.cx)).toEqual([1, 3, 5]);
    expect(steadyDew(dew).map((d) => d.cx)).toEqual([2, 4]);
  });

  test('the dust is a fixed beam over four mote fields that each drift one tile', () => {
    const plan = dustPlan(spookyTokens.gradient.dust, 393, 852);
    expect(plan.beams).toHaveLength(1);
    expect(plan.motes.map((m) => m.drift)).toEqual([
      [173, -211],
      [-127, -157],
      [233, -291],
      [-97, -131],
    ]);
    const first = plan.motes[0];
    expect(first.radius).toBe(1.5);
    expect(first.positions).toEqual([0, 0.7 / 1.5, 1]);
    // the first mote of the field sits at the centre of its tile (20 + 173/2, 30 + 211/2)
    expect(first.centres).toContainEqual([106.5, 135.5]);
    // the field reaches a tile past every edge, so the drift never shows its end
    const xs = first.centres.map(([x]) => x);
    const ys = first.centres.map(([, y]) => y);
    expect(Math.min(...xs)).toBeLessThanOrEqual(-173);
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(393 + 173);
    expect(Math.min(...ys)).toBeLessThanOrEqual(-211);
    expect(Math.max(...ys)).toBeGreaterThanOrEqual(852 + 211);
  });
});
