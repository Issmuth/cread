/**
 * The splash gate (2.4, 2.8, 2.9). `holdSplash()` runs when the root layout module loads, so the
 * native splash screen stays up and the 5 s cap counts from the start of the launch loads. The root
 * layout renders nothing until the fonts and stores are ready (or the cap passes); `useSplashRelease`
 * then hides the splash screen once the first screen is the focused route and no query is pending,
 * one frame after that screen has drawn in the persisted theme, or at the cap.
 */
import { useQueryClient } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { splashMayHide, splashTimeLeft } from './launch';

let startedAt: number | null = null;
let released = false;

/** Keeps the native splash screen up and starts the cap. Idempotent. */
export function holdSplash(now: number = Date.now()): void {
  if (startedAt !== null) return;
  startedAt = now;
  SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

function capStart(): number {
  if (startedAt === null) holdSplash();
  return startedAt ?? Date.now();
}

function releaseSplash(): void {
  if (released) return;
  released = true;
  SplashScreen.hide();
}

/** True once the 5 s cap has passed since `holdSplash()`. */
export function useSplashCap(): boolean {
  const [reached, setReached] = useState(() => splashTimeLeft(capStart(), Date.now()) === 0);
  useEffect(() => {
    if (reached) return;
    const timer = setTimeout(() => setReached(true), splashTimeLeft(capStart(), Date.now()));
    return () => clearTimeout(timer);
  }, [reached]);
  return reached;
}

/** Hides the splash screen when `splashMayHide` allows it. `firstScreenShown`: a screen is focused. */
export function useSplashRelease(firstScreenShown: boolean): void {
  const client = useQueryClient();
  const capReached = useSplashCap();
  useEffect(() => {
    if (released) return;
    let frame: number | null = null;
    let unsubscribe = () => {};
    const check = () => {
      const queriesSettled = client.isFetching() === 0;
      if (!splashMayHide({ firstScreenShown, queriesSettled, capReached })) return false;
      unsubscribe();
      // One frame later, so the first screen has drawn before the splash screen goes (2.9).
      frame = requestAnimationFrame(releaseSplash);
      return true;
    };
    // The first screen's queries start in its effects, which run before this one; wait a frame
    // anyway so a screen that mounts one commit later is counted too.
    frame = requestAnimationFrame(() => {
      frame = null;
      if (!check()) unsubscribe = client.getQueryCache().subscribe(() => void check());
    });
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [client, firstScreenShown, capReached]);
}
