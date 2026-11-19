/**
 * Whether the screen around a component is in focus, for the components inside a screen frame.
 *
 * The navigator's own focus flag is a context every reader re-renders on at once, in the same render
 * as the navigation: on a tap, every liquid bar, candle, eye and sheet of the screen being left
 * re-rendered before the new screen could draw. `CreadScreen` passes the flag down as a deferred
 * value instead, so only the frame answers the change at once and its contents catch up at low
 * priority, after the new screen is on view. Outside a frame (a component test) a screen counts as
 * focused.
 */
import { createContext, useContext } from 'react';

const ScreenFocusContext = createContext(true);

export const ScreenFocusProvider = ScreenFocusContext.Provider;

export function useScreenFocused(): boolean {
  return useContext(ScreenFocusContext);
}
