/**
 * Opening screens and going back through the Navigation_History (16.8, 16.9, 16.12, 16.14, 17.9).
 *
 * Every operation goes through Expo Router's `router`, whose calls are queued and applied in order to
 * the latest state, so a run of `back()` calls removes that many history entries. The history itself
 * is read from the root navigation state (`history.ts`).
 */
import { router, useNavigationContainerRef, type Href } from 'expo-router';
import { useCallback } from 'react';

import { backAction } from './backTargets';
import { findSameSubject, navigationHistory, positionChanged, type HistoryEntry, type NavState, type ScreenParams } from './history';
import { screenPath, TAB_ROOT, tabOf, type ScreenId } from './screens';

/** The root navigation container, as `useNavigationContainerRef()` returns it. */
export interface RootNavigation {
  isReady(): boolean;
  getRootState(): NavState;
}

export function useRootNavigation(): RootNavigation {
  return useNavigationContainerRef();
}

export function hrefOf(screen: ScreenId, params: ScreenParams = {}): Href {
  return Object.keys(params).length === 0 ? screenPath(screen) : { pathname: screenPath(screen), params };
}

/** The current Navigation_History, empty before the navigator has mounted. */
export function currentHistory(root: RootNavigation): HistoryEntry[] {
  return root.isReady() ? navigationHistory(root.getRootState()) : [];
}

/** The screen shown now, or `null` on a route that is not one of the 52 screens. */
export function currentScreen(root: RootNavigation): ScreenId | null {
  return currentHistory(root).at(-1)?.screen ?? null;
}

const TAB_OF_ROOT: Partial<Readonly<Record<ScreenId, keyof typeof TAB_ROOT>>> = Object.fromEntries(
  Object.entries(TAB_ROOT).map(([tab, root]) => [root, tab]),
);

/**
 * Opens `screen` for the subject `params` names (16.14, 17.9). When the Navigation_History already
 * holds that screen with that subject, including the current screen, it returns to that entry and
 * removes every entry after it; a Reader_Screen entry also moves to the page or chapter in `params`.
 * Otherwise a tab root opens its tab at the root (16.7) and any other screen is added on top.
 */
export function openScreen(root: RootNavigation, screen: ScreenId, params: ScreenParams = {}): void {
  const history = currentHistory(root);
  const at = findSameSubject(history, screen, params);
  if (at !== -1) {
    // stop where nothing is left to go back to: another navigation (the signed-out guard) may have run first
    for (let step = history.length - 1; step > at && router.canGoBack(); step--) router.back();
    const entry = history[at].params;
    if (positionChanged(screen, entry, params)) router.dismissTo(hrefOf(screen, { ...entry, ...params }));
    return;
  }
  const tab = TAB_OF_ROOT[screen];
  if (tab !== undefined) {
    const current = history.at(-1)?.screen ?? null;
    // In the current tab, a stack entered above its root gets the root in place of the current screen.
    // The params go along: a tab root may be opened on something, such as the Club_Screen on a club
    // just joined or made (device check: the club was dropped and the first club shown).
    if (current !== null && tabOf(current) === tab) router.dismissTo(hrefOf(screen, params));
    else router.navigate(hrefOf(screen, params));
    return;
  }
  router.push(hrefOf(screen, params));
}

/**
 * Opens `screen` with the Navigation_History cleared (16.12): back to the first entry, then that entry
 * is replaced, so no back press from `screen` reaches a screen shown before.
 */
export function openWithClearedHistory(_root: RootNavigation, screen: ScreenId, params: ScreenParams = {}): void {
  // Pop the stack on show to its first screen, then put `screen` in that one's place. Stepping back
  // entry by entry ran out of entries when another navigation had already moved (log out: the screen
  // and the signed-out guard both clear), and the extra GO_BACK went unhandled (device review, 30 Nov).
  if (router.canDismiss()) router.dismissAll();
  router.replace(hrefOf(screen, params));
}

/**
 * A back press on `screen` (16.8, 16.9, 16.13): the previous screen in the Navigation_History, else
 * `target` (a screen's own Back target, such as Edit_Mode's, 26.3) or the Flow_Map Back target or the
 * Android fallback, opened in place of `screen`. False when the press is left to the system.
 */
export function goBackFrom(screen: ScreenId | null, target?: ScreenId): boolean {
  const action = backAction(screen, router.canGoBack());
  if (action.kind === 'back') {
    router.back();
    return true;
  }
  const destination = target ?? (action.kind === 'open' ? action.screen : null);
  if (destination === null) return false;
  router.replace(hrefOf(destination));
  return true;
}

/** `open(screen, params)` for controls and tabs (16.14). */
export function useOpen(): (screen: ScreenId, params?: ScreenParams) => void {
  const root = useRootNavigation();
  return useCallback((screen: ScreenId, params?: ScreenParams) => openScreen(root, screen, params), [root]);
}

/** `back()` for the Back control of `screen` (16.8, 16.9); `target` overrides the Flow_Map target. */
export function useBack(screen: ScreenId, target?: ScreenId): () => void {
  return useCallback(() => {
    goBackFrom(screen, target);
  }, [screen, target]);
}

/**
 * `open(screen, params)` with the Navigation_History cleared, after a session change (16.12), such as
 * the end of onboarding opening the Reader_Screen on the first book (25.3).
 */
export function useOpenWithClearedHistory(): (screen: ScreenId, params?: ScreenParams) => void {
  const root = useRootNavigation();
  return useCallback(
    (screen: ScreenId, params?: ScreenParams) => openWithClearedHistory(root, screen, params),
    [root],
  );
}
