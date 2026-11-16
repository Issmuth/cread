/**
 * What the haunt layer's actors (the spiders of Requirement 67) need from their screen's Spooky_Layer:
 * the dealt scene, whether the screen is live, a way to shake a web (a sitter running off shakes
 * the web it sat in, `place()` in design/spooky.js) and the touches the screen frame sees.
 */
import { createContext, useContext } from 'react';

import type { SpookyScene } from '@/engines/spookyScene';

/** A touch at (`x`, `y`) in the screen's coordinates, at time `now` (ms). */
export type SpookyTouchListener = (x: number, y: number, now: number) => void;

export interface SpookyLayerState {
  readonly scene: SpookyScene;
  /** The Spooky_Theme is on, the screen is focused, the app is in the foreground and the Motion_Policy is off. */
  readonly live: boolean;
  /** Plays the tremble of web `index` (0 is `scene.main`, 1 is `scene.second`) at once, with no 1.4 s gap. */
  readonly trembleWeb: (index: number) => void;
  /** Hears every touch after the webs have; returns the function that stops listening. */
  readonly subscribeTouch: (listener: SpookyTouchListener) => () => void;
}

export const SpookyLayerContext = createContext<SpookyLayerState | null>(null);

/** The screen's Spooky_Layer, or null outside the haunt layer or by day. */
export function useSpookyLayerState(): SpookyLayerState | null {
  return useContext(SpookyLayerContext);
}
