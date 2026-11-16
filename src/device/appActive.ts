/**
 * Whether the app is in the foreground, as an external store over React Native's `AppState`, so
 * effects can pause while the app is in the background (66.8), as the Prototype's `document.hidden`
 * check does. The state is unknown before the first report; that counts as the foreground.
 */
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

export const isForeground = (state: string | null | undefined): boolean => state !== 'background' && state !== 'inactive';

function subscribe(listener: () => void): () => void {
  const subscription = AppState.addEventListener('change', listener);
  return () => subscription.remove();
}

const snapshot = (): boolean => isForeground(AppState.currentState);

export function useAppActive(): boolean {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
