/**
 * System bar content colour (Requirements 2.6, 2.10). Pure: no React Native import.
 *
 * The status bar and the Android navigation bar draw their content dark over a Light_Background and
 * light over any other background, where the background is the area directly under each bar.
 * Screens and Bottom_Sheets publish those two colours; the latest active request wins, and the
 * Theme's `paper` is the fallback while nothing is published.
 */
import { contrast, parseHex, type RGB } from '@/engines/labColour';

/** The colour of the bar content (clock and icons, or navigation buttons). */
export type BarContent = 'dark' | 'light';

/** What a screen or Bottom_Sheet asks of the system bars. */
export interface BarRequest {
  /** Background colour directly under the status bar. */
  readonly top: string;
  /** Background colour directly under the Android navigation bar. */
  readonly bottom: string;
  /** The Reader_Screen hides the status bar (37.1). */
  readonly statusHidden?: boolean;
}

export interface BarState {
  readonly status: BarContent;
  readonly statusHidden: boolean;
  readonly navigation: BarContent;
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];

/** `#rgb` or `#rrggbb` to its channels; `null` for anything else (rgba, names, translucent hex). */
export function parseOpaqueHex(colour: string): RGB | null {
  const c = colour.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(c)) return parseHex(c);
  if (/^#[0-9a-f]{3}$/.test(c)) return parseHex(`#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`);
  return null;
}

/**
 * Content colour over a background: dark when black content contrasts with it at least as much as
 * white content does, so the Light_Background colours (Day `paper`, Aged `#d8c8b2`, Sharp `#fbf6ec`)
 * get dark content and `coal`, `well`, Night paper and every Spooky_Theme screen colour get light.
 * A colour that is not opaque hex counts as a dark background.
 */
export function barContentOver(background: string): BarContent {
  const rgb = parseOpaqueHex(background);
  if (rgb === null) return 'light';
  return contrast(rgb, BLACK) >= contrast(rgb, WHITE) ? 'dark' : 'light';
}

export function resolveBars(request: BarRequest): BarState {
  return {
    status: barContentOver(request.top),
    statusHidden: request.statusHidden ?? false,
    navigation: barContentOver(request.bottom),
  };
}

export function sameBars(a: BarState, b: BarState): boolean {
  return a.status === b.status && a.statusHidden === b.statusHidden && a.navigation === b.navigation;
}

export interface BarRegistry {
  /** Adds a request on top of the others; returns its id. */
  push: (request: BarRequest) => number;
  /** Replaces a request in place, keeping its order. */
  update: (id: number, request: BarRequest) => void;
  remove: (id: number) => void;
  /** The request used while no request is active (the Theme's paper). */
  setFallback: (request: BarRequest) => void;
  /** The bar state of the latest pushed request, or of the fallback. */
  current: () => BarState;
  /** Called after every change that alters `current()`. */
  subscribe: (listener: (state: BarState) => void) => () => void;
}

export function createBarRegistry(fallback: BarRequest): BarRegistry {
  const entries: { id: number; request: BarRequest }[] = [];
  const listeners = new Set<(state: BarState) => void>();
  let base = fallback;
  let nextId = 1;
  let last = resolveBars(base);

  const compute = (): BarState => {
    const top = entries[entries.length - 1];
    return resolveBars(top ? top.request : base);
  };
  const changed = () => {
    const next = compute();
    if (sameBars(next, last)) return;
    last = next;
    listeners.forEach((listener) => listener(next));
  };

  return {
    push: (request) => {
      const id = nextId++;
      entries.push({ id, request });
      changed();
      return id;
    },
    update: (id, request) => {
      const entry = entries.find((e) => e.id === id);
      if (!entry) return;
      entry.request = request;
      changed();
    },
    remove: (id) => {
      const index = entries.findIndex((e) => e.id === id);
      if (index === -1) return;
      entries.splice(index, 1);
      changed();
    },
    setFallback: (request) => {
      base = request;
      changed();
    },
    current: () => last,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
