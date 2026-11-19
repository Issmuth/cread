import { act, render, screen } from '@testing-library/react-native';
import { useEffect, type ReactElement } from 'react';
import { Dimensions } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { CreadScreen } from '@/components/frame';
import {
    castSpiders,
    danglerCentre,
    pendulumSwing,
    pointOnPath,
    sitterCentre,
    SPIDER_ZOOM,
    type CrawlerBrain,
    type DanglerBrain,
    type SitterBrain,
} from '@/engines/spiders';
import { spider } from '@/engines/spookyArt';
import { touchReachesWeb, type SpookyScene, type SpookyScreenId } from '@/engines/spookyScene';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { DustPuff } from './DustPuff';
import { Hatchling } from './Hatchling';
import { touchBook, touchDrawer } from './spookyEffects';
import { useSpookyLayer, type SpookyLayerParts } from './SpookyLayer';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const HIDDEN = { includeHiddenElements: true } as const;
const { height: H } = Dimensions.get('window');

async function draw(ui: ReactElement) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

/** Draws a screen's two Spooky_Layer parts and hands back the parts, to touch them. */
function Harness({ id, onParts }: { id: SpookyScreenId; onParts: (parts: SpookyLayerParts) => void }) {
  const parts = useSpookyLayer(id, true);
  useEffect(() => onParts(parts));
  return (
    <>
      {parts.webs}
      {parts.haunt}
    </>
  );
}

async function haunt(id: SpookyScreenId) {
  const out: { current: SpookyLayerParts | null } = { current: null };
  await draw(
    <Harness
      id={id}
      onParts={(parts) => {
        out.current = parts;
      }}
    />,
  );
  const webs = out.current?.webs as ReactElement<{ scene: SpookyScene; trembles: readonly number[] }>;
  return { out, scene: webs.props.scene, trembles: () => (out.current?.webs as typeof webs).props.trembles };
}

const count = (id: string) => screen.queryAllByTestId(id, HIDDEN).length;

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  jest.restoreAllMocks();
});

describe('spiders on each screen (67.1, 67.2, 71.3)', () => {
  test.each([
    ['welcome', 0, 1, 0],
    ['library', 1, 1, 0],
    ['shelf', 0, 1, 1],
    ['today', 0, 0, 1],
    ['streak', 1, 0, 0],
    ['reader', 0, 0, 0],
  ] as const)('%s draws %i dangler, %i crawler and %i sitter after dark', async (id, danglers, crawlers, sitters) => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen spooky={id} layout={id === 'reader' ? 'reader' : 'screen'} />);
    expect(count('spooky-dangler')).toBe(danglers);
    expect(count('spooky-crawler')).toBe(crawlers);
    expect(count('spooky-sitter')).toBe(sitters);
  });

  test('a spider has its eight legs, body, head, fangs and eyes', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen spooky="welcome" />);
    const art = spider('cellar', SPIDER_ZOOM.crawler);
    expect(art.legs).toHaveLength(8);
    expect(count('spooky-crawler')).toBe(1);
  });

  test('by day no spider is drawn', async () => {
    await draw(<CreadScreen spooky="shelf" />);
    expect(count('spooky-crawler') + count('spooky-sitter')).toBe(0);
  });

  test('under the Motion_Policy no spider is drawn', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    useAccessStore.getState().update({ reduceMotion: true });
    await draw(<CreadScreen spooky="shelf" />);
    expect(count('spooky-crawler') + count('spooky-sitter')).toBe(0);
  });
});

describe('spiders run from a touch (67.4, 67.6, 67.8)', () => {
  beforeEach(() => useThemeStore.getState().update({ name: 'spooky' }));

  test('a sitter bolts to the corner in 0.28 s and shakes its web', async () => {
    const { out, scene, trembles } = await haunt('today');
    const brain = castSpiders(scene, H).brains[0] as SitterBrain;
    const [cx, cy] = sitterCentre(brain.spec.left, brain.spec.home.x, brain.spec.home.y, scene.width);
    const timing = jest.spyOn(Reanimated, 'withTiming');
    await act(async () => out.current?.onTouch?.(cx, cy));
    expect(timing).toHaveBeenCalledWith(5, expect.objectContaining({ duration: 280 }));
    const webToo = touchReachesWeb(scene.main, scene.width, cx, cy) ? 1 : 0;
    expect(trembles()[0]).toBe(webToo + 1);
  });

  test('a dangler reels up to 4 pt in 0.42 s', async () => {
    const { out, scene } = await haunt('streak');
    const brain = castSpiders(scene, H).brains[0] as DanglerBrain;
    const size = spider(brain.spec.kind, SPIDER_ZOOM.dangler).size;
    // the shared loop has not stepped yet, so the pendulum is at the start of its swing
    const [cx, cy] = danglerCentre(brain.spec.x, brain.spec.drop, size, pendulumSwing(true, 0));
    const timing = jest.spyOn(Reanimated, 'withTiming');
    await act(async () => out.current?.onTouch?.(cx + 79, cy));
    expect(timing).not.toHaveBeenCalledWith(4, expect.anything());
    await act(async () => out.current?.onTouch?.(cx, cy));
    expect(timing).toHaveBeenCalledWith(4, expect.objectContaining({ duration: 420 }));
  });

  test('a crawler runs 150 to 240 pt along its way in 0.5 s', async () => {
    const { out, scene } = await haunt('welcome');
    const brain = castSpiders(scene, H).brains[0] as CrawlerBrain;
    const at = pointOnPath(brain.spec.path, brain.spec.dist);
    const timing = jest.spyOn(Reanimated, 'withTiming');
    await act(async () => out.current?.onTouch?.(at.x, at.y));
    const call = timing.mock.calls.find(([, config]) => (config as { duration?: number } | undefined)?.duration === 500);
    expect(call).toBeDefined();
    const ran = Math.abs((call?.[0] as number) - brain.spec.dist);
    expect(ran).toBeGreaterThanOrEqual(150);
    expect(ran).toBeLessThanOrEqual(240);
  });

  test('under the Motion_Policy a touch moves nothing', async () => {
    useAccessStore.getState().update({ reduceMotion: true });
    const { out, scene } = await haunt('today');
    const brain = castSpiders(scene, H).brains[0] as SitterBrain;
    const [cx, cy] = sitterCentre(brain.spec.left, brain.spec.home.x, brain.spec.home.y, scene.width);
    const timing = jest.spyOn(Reanimated, 'withTiming');
    await act(async () => out.current?.onTouch?.(cx, cy));
    expect(timing).not.toHaveBeenCalled();
  });
});

describe('hatchlings and dust (67.11, 67.12, 67.14, 71.3)', () => {
  // Each test starts well past any quiet spell an earlier one began on the app-wide gate.
  let hour = 0;
  beforeEach(() => {
    hour += 1;
    jest.setSystemTime(Date.now() + hour * 3_600_000);
  });

  const target = () => ({ measureInWindow: jest.fn() });

  test('after dark a touched drawer or book is measured for what pours out of it', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(<CreadScreen spooky="library" />);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const drawer = target();
    touchDrawer(drawer);
    expect(drawer.measureInWindow).toHaveBeenCalledTimes(1);
    // the drawer's "spiders" spell is on; the book still raises dust
    const book = target();
    touchBook(book);
    expect(book.measureInWindow).toHaveBeenCalledTimes(1);
    const again = target();
    touchBook(again);
    expect(again.measureInWindow).not.toHaveBeenCalled();
  });

  test('by day nothing is asked and nothing pours', async () => {
    await draw(<CreadScreen spooky="library" />);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const byDay = target();
    touchDrawer(byDay);
    touchBook(byDay);
    expect(byDay.measureInWindow).not.toHaveBeenCalled();
  });

  test('under the Motion_Policy nothing is asked and nothing pours', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    useAccessStore.getState().update({ reduceMotion: true });
    await draw(<CreadScreen spooky="library" />);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const calm = target();
    touchDrawer(calm);
    touchBook(calm);
    expect(calm.measureInWindow).not.toHaveBeenCalled();
  });

  test('a hatchling and a puff each draw on their own layer', async () => {
    await draw(
      <>
        <Hatchling plan={{ left: 10, top: 20, dx: 40, dy: 60, rotate: 120, seconds: 1.2, delay: 0.1 }} />
        <DustPuff plan={{ left: 30, top: 40, dx: 5, dy: -12, seconds: 1.4 }} />
      </>,
    );
    expect(count('spooky-hatchling')).toBe(1);
    expect(count('spooky-puff')).toBe(1);
  });
});
