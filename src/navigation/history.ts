/**
 * The Navigation_History (16.8, 16.14) read from the Navigator's state tree.
 *
 * Pure: no React or React Native import. The history is not stored separately: it is derived from
 * the state that Expo Router keeps, so it can never drift from what a back press does. Each entry is
 * one screen the next back steps return to, in order, ending with the current screen:
 * - a stack contributes its routes up to its focused one, each expanded into its own history;
 * - a tab navigator (`backBehavior="history"`) contributes the tabs in its `history` order, each
 *   expanded into its stack, because a back press pops the focused tab's stack before it returns to
 *   the tab visited before;
 * - a route without a nested navigator is one entry.
 *
 * A back press therefore removes exactly the last entry, and returning to entry `i` takes
 * `entries.length − 1 − i` back presses.
 */
import { SCREENS, type ScreenId } from './screens';

/** The parts of a navigator route that the history reads. */
export interface NavRoute {
  readonly key?: string;
  readonly name: string;
  readonly params?: object;
  readonly state?: NavState;
}

/** The parts of a navigator state that the history reads. */
export interface NavState {
  readonly type?: string;
  readonly index?: number;
  readonly routes: readonly NavRoute[];
  readonly history?: readonly unknown[];
}

/** Search params as screens receive them: every value a string. */
export type ScreenParams = Readonly<Record<string, string>>;

export interface HistoryEntry {
  /** The screen shown, or `null` for a route that is not one of the 52 screens (the launch route). */
  readonly screen: ScreenId | null;
  readonly params: ScreenParams;
}

/** The screen a route name stands for: the last path segment of the name (`(full)/streak` → `streak`). */
export function screenOfRouteName(name: string): ScreenId | null {
  const id = name.slice(name.lastIndexOf('/') + 1);
  return Object.hasOwn(SCREENS, id) ? (id as ScreenId) : null;
}

function stringParams(params: object | undefined): ScreenParams {
  const out: Record<string, string> = {};
  if (params === undefined) return out;
  for (const [name, value] of Object.entries(params)) {
    // Navigator bookkeeping (`screen`, `params`, `__…`) is not a search param of the screen.
    if (name.startsWith('__') || typeof value === 'object') continue;
    if (value !== undefined) out[name] = String(value);
  }
  return out;
}

function isRouteHistoryItem(item: unknown): item is { readonly type: 'route'; readonly key: string } {
  return (
    typeof item === 'object' &&
    item !== null &&
    (item as { type?: unknown }).type === 'route' &&
    typeof (item as { key?: unknown }).key === 'string'
  );
}

function focusedIndex(state: NavState): number {
  const last = state.routes.length - 1;
  return Math.min(Math.max(state.index ?? last, 0), last);
}

function routeHistory(route: NavRoute): HistoryEntry[] {
  if (route.state !== undefined && route.state.routes.length > 0) return navigationHistory(route.state);
  return [{ screen: screenOfRouteName(route.name), params: stringParams(route.params) }];
}

/** The Navigation_History of `state`, oldest first, ending with the current screen. */
export function navigationHistory(state: NavState | undefined): HistoryEntry[] {
  if (state === undefined || state.routes.length === 0) return [];
  if (state.type === 'tab') {
    const visited = (state.history ?? []).filter(isRouteHistoryItem);
    const routes = visited
      .map((item) => state.routes.find((route) => route.key === item.key))
      .filter((route): route is NavRoute => route !== undefined);
    // A tab state without a history shows its focused tab only.
    const shown = routes.length > 0 ? routes : [state.routes[focusedIndex(state)]];
    return shown.flatMap(routeHistory);
  }
  return state.routes.slice(0, focusedIndex(state) + 1).flatMap(routeHistory);
}

/**
 * Params that place the User inside a screen's subject rather than name it (17.9): opening the
 * Reader_Screen at another page or chapter of a book already in the history returns to that entry
 * and moves it there.
 */
export const POSITION_PARAMS: Partial<Readonly<Record<ScreenId, readonly string[]>>> = {
  reader: ['page', 'chapter', 'at', 'hunt'],
};

/** The subject of a screen as a comparable string: its params other than position params, sorted. */
export function subjectOf(screen: ScreenId, params: ScreenParams = {}): string {
  const position = POSITION_PARAMS[screen] ?? [];
  const named = Object.keys(params)
    .filter((name) => !position.includes(name))
    .sort()
    .map((name) => [name, params[name]]);
  return JSON.stringify(named);
}

/** The index of the earliest entry showing `screen` with the same subject, or −1 when there is none. */
export function findSameSubject(history: readonly HistoryEntry[], screen: ScreenId, params: ScreenParams = {}): number {
  const subject = subjectOf(screen, params);
  return history.findIndex((entry) => entry.screen === screen && subjectOf(screen, entry.params) === subject);
}

/** Whether opening `params` on an entry with `current` params must also move it (17.9). */
export function positionChanged(screen: ScreenId, current: ScreenParams, params: ScreenParams): boolean {
  return (POSITION_PARAMS[screen] ?? []).some(
    (name) => params[name] !== undefined && current[name] !== params[name],
  );
}
