/**
 * `useMotionPolicy()`: true (calm) while the in-app "Reduce motion" setting or the operating
 * system's reduce-motion setting is on, following a change of either at once (71.1).
 */
import { useSyncExternalStore } from 'react';

import { osReduceMotionEnabled, subscribeOsReduceMotion } from '@/device/reduceMotion';
import { useAccessStore } from '@/state/access';

export function motionPolicy(inAppReduceMotion: boolean, osReduceMotion: boolean): boolean {
  return inAppReduceMotion || osReduceMotion;
}

export function useMotionPolicy(): boolean {
  const inApp = useAccessStore((state) => state.reduceMotion);
  const os = useSyncExternalStore(subscribeOsReduceMotion, osReduceMotionEnabled, osReduceMotionEnabled);
  return motionPolicy(inApp, os);
}
