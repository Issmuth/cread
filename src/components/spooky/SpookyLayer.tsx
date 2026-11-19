/**
 * The Spooky_Layer (Requirement 66): the two layers design/spooky.js `build()` adds to every screen.
 *
 *   .webs{position:absolute;inset:0;overflow:hidden;pointer-events:none}          (first in the screen)
 *   .haunt{position:absolute;inset:0;z-index:9;overflow:hidden;pointer-events:none} (last in the screen)
 *
 * - Webs layer, behind the content: the floor fog (`.phone::before`, which the Prototype paints
 *   before `.webs`), then the corner web, the second web and the drape, recorded once as Skia
 *   pictures per screen visit (66.10).
 * - Haunt layer, in front of the content: the corner light (`.haunt::before`), the dust under its
 *   fixed beam mask (66.11), then the spiders of Requirement 67 (`SpiderLayer`) and the hatchlings
 *   and dust puffs that touches pour out (`EffectsLayer`).
 * - The Reader_Screen and Aids_Screen keep one small corner web and the dust: no fog and no light
 *   (spooky.css line 226).
 * - The vignette (66.9) is the `.spooky .phone` inset shadow, drawn by the frame's PaperBackground.
 *
 * Both layers ignore touches and are hidden from screen readers (66.1); by day nothing is drawn
 * (66.2). Everything moves only while the screen is focused, the app is in the foreground and the
 * Motion_Policy is off (66.5, 66.8); otherwise it holds its CSS rest look. The frame's Gesture
 * Handler observer reports each touch (67.16): one within 42 % of a web's width of its centre shakes
 * it, at most once every 1.4 s (66.7), then the spiders hear it. Skia is native only, so on
 * web the webs and dust are left out and the fog and light remain (85.2).
 */
import { memo, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useAppActive } from '@/device/appActive';
import { sceneWebs, spookyScene, touchReachesWeb, WEB_TREMBLE_GAP_MS, type SpookyScene, type SpookyScreenId } from '@/engines/spookyScene';
import { useTheme, useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { DustBeam } from './DustBeam';
import { EffectsLayer } from './EffectsLayer';
import { FloorFog } from './FloorFog';
import { GutterLight } from './GutterLight';
import { SpiderLayer } from './SpiderLayer';
import { SpookyLayerContext, type SpookyLayerState, type SpookyTouchListener } from './spookyContext';
import type { SpookyTouch } from './SpookyTouchObserver';
import { SpookyWeb } from './SpookyWeb';
import { cornerWebPictures, drapePictures } from './webPictures';

const SKIA = Platform.OS !== 'web';

export interface SpookyLayerParts {
  /** The webs layer for `CreadScreen`'s `.webs` slot; undefined by day. */
  readonly webs: ReactNode | undefined;
  /** The haunt layer for `CreadScreen`'s `.haunt` slot; undefined by day. */
  readonly haunt: ReactNode | undefined;
  /** For the frame's `SpookyTouchObserver`: a touch at (`x`, `y`) in the frame; undefined by day. */
  readonly onTouch: SpookyTouch | undefined;
}

type Trembles = readonly [main: number, second: number];

const WebsLayer = memo(function WebsLayer({ scene, live, trembles }: { scene: SpookyScene; live: boolean; trembles: Trembles }) {
  const tokens = useTokens();
  const art = useMemo(
    () =>
      SKIA
        ? {
            main: cornerWebPictures(scene.main, tokens),
            second: scene.second === null ? null : cornerWebPictures(scene.second, tokens),
            drape: scene.drape === null ? null : drapePictures(scene.drape, tokens),
          }
        : null,
    [scene, tokens],
  );
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} testID="spooky-webs" pointerEvents="none" style={StyleSheet.absoluteFill}>
      {scene.quiet ? null : <FloorFog width={scene.width} live={live} />}
      {art === null ? null : (
        <>
          <SpookyWeb
            testID="spooky-web-main"
            art={art.main}
            place={scene.main.left ? 'left' : 'right'}
            boxWidth={scene.main.size}
            swaySeconds={scene.main.swaySeconds}
            live={live}
            trembles={trembles[0]}
          />
          {art.second !== null && scene.second !== null ? (
            <SpookyWeb
              testID="spooky-web-second"
              art={art.second}
              place={scene.second.left ? 'left' : 'right'}
              boxWidth={scene.second.size}
              swaySeconds={scene.second.swaySeconds}
              live={live}
              trembles={trembles[1]}
            />
          ) : null}
          {art.drape !== null && scene.drape !== null ? (
            <SpookyWeb
              testID="spooky-drape"
              art={art.drape}
              place="top"
              boxWidth={scene.drape.width}
              swaySeconds={scene.drape.swaySeconds}
              live={live}
              trembles={0}
            />
          ) : null}
        </>
      )}
    </View>
  );
});

const HauntLayer = memo(function HauntLayer({ state, height }: { state: SpookyLayerState; height: number }) {
  const { scene, live } = state;
  return (
    <SpookyLayerContext.Provider value={state}>
      <View {...HIDDEN_FROM_SCREEN_READERS} testID="spooky-haunt" pointerEvents="none" style={StyleSheet.absoluteFill}>
        {scene.quiet ? null : <GutterLight live={live} />}
        {SKIA ? <DustBeam width={scene.width} height={height} live={live} /> : null}
        <SpiderLayer state={state} height={height} />
        <EffectsLayer live={live} />
      </View>
    </SpookyLayerContext.Provider>
  );
});

/**
 * The Spooky_Layer of screen `screen` (none when undefined), as parts for the screen frame; `focused`
 * is the screen's focus as the frame passes it to its contents (`screenFocus`).
 */
export function useSpookyLayer(screen: SpookyScreenId | undefined, focused: boolean): SpookyLayerParts {
  const { name } = useTheme();
  const foreground = useAppActive();
  const calm = useMotionPolicy();
  const { width, height } = useWindowDimensions();
  const on = screen !== undefined && name === 'spooky';
  const live = on && focused && foreground && !calm;

  const scene = useMemo(() => (on && screen !== undefined ? spookyScene(screen, width) : null), [on, screen, width]);
  const [trembles, setTrembles] = useState<Trembles>([0, 0]);
  const lastTremble = useRef<[number, number]>([-Infinity, -Infinity]);

  const trembleWeb = useCallback((index: number) => {
    setTrembles(([main, second]) => (index === 0 ? [main + 1, second] : [main, second + 1]));
  }, []);

  const [listeners] = useState(() => new Set<SpookyTouchListener>());
  const subscribeTouch = useCallback(
    (listener: SpookyTouchListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [listeners],
  );

  // `loop()`: the webs first, then the spiders, in the order `build()` added them.
  const onTouch = useCallback(
    (x: number, y: number) => {
      if (scene === null || !live) return;
      const now = Date.now();
      sceneWebs(scene).forEach((web, i) => {
        if (!touchReachesWeb(web, scene.width, x, y) || now - lastTremble.current[i] <= WEB_TREMBLE_GAP_MS) return;
        lastTremble.current[i] = now;
        trembleWeb(i);
      });
      for (const listener of listeners) listener(x, y, now);
    },
    [scene, live, trembleWeb, listeners],
  );

  const state = useMemo<SpookyLayerState | null>(
    () => (scene === null ? null : { scene, live, trembleWeb, subscribeTouch }),
    [scene, live, trembleWeb, subscribeTouch],
  );

  if (scene === null || state === null) return { webs: undefined, haunt: undefined, onTouch: undefined };
  return {
    webs: <WebsLayer scene={scene} live={live} trembles={trembles} />,
    haunt: <HauntLayer state={state} height={height} />,
    onTouch,
  };
}
