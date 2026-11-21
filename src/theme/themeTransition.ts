/**
 * Theme_Controls' theme change with the nightfall and dawn transitions (4.4 to 4.7, 4.10, 4.11),
 * ported from `window.spookyTransition` in `design/spooky.js`:
 *
 *   if (changing) return;
 *   if (still()) return apply();
 *   changing = true; ...veil...;
 *   setTimeout(() => { apply(); changing = false; veil off; if (to) bats(6); setTimeout(remove veil, 800); }, to ? 640 : 330);
 *
 * and the Room_Screen cards' `if (to === active) return` (4.11). The controller owns the timers and
 * a snapshot of what the overlay draws (veils and bat flocks); `ThemeTransitionOverlay` renders it
 * and animates it on the UI thread. No React here: the hook in `useThemeTransition.ts` binds it.
 */
import {
  APPLY_AT_MS,
  BAT_COUNT,
  batFlights,
  transitionKind,
  VEIL_REMOVE_AFTER_APPLY_MS,
  type BatFlight,
  type ThemeTransitionKind,
} from '@/engines/nightfall';
import { useThemeStore } from '@/state/theme';

import { applyTheme } from './applyTheme';
import type { ThemeName } from './types';

export interface VeilState {
  readonly id: number;
  readonly kind: ThemeTransitionKind;
  /** `in` fades to 1 from the press; `out` fades to 0 from the moment the theme is applied. */
  readonly phase: 'in' | 'out';
}

export interface BatState {
  readonly id: number;
  readonly flight: BatFlight;
}

/** One `bats(n)` call: its bats flap and bob in step, as they are added to the page together. */
export interface FlockState {
  readonly id: number;
  readonly bats: readonly BatState[];
}

export interface ThemeTransitionSnapshot {
  readonly veils: readonly VeilState[];
  readonly flocks: readonly FlockState[];
  /** `changing`: from the press until the theme is applied; Theme_Control presses are ignored (4.7). */
  readonly changing: boolean;
}

/**
 * - `unchanged`: the target is already the active theme (4.11).
 * - `ignored`: a transition has not applied its theme yet (4.7).
 * - `applied`: the Motion_Policy is on; the theme changed on the press (4.6).
 * - `started`: a nightfall or dawn transition is playing (4.4, 4.5).
 */
export type ThemeChangeResult = 'unchanged' | 'ignored' | 'applied' | 'started';

export interface ThemeChangeOptions {
  /** The Motion_Policy at the press. */
  readonly calm: boolean;
  /** The screen size in pt (`innerWidth`, `innerHeight`) for the bats' flights. */
  readonly width: number;
  readonly height: number;
}

export interface ThemeTransitionDeps {
  readonly activeTheme: () => ThemeName;
  readonly apply: (name: ThemeName) => void;
  readonly schedule: (run: () => void, ms: number) => void;
  /** Runs `run` once what was just rendered is on the screen. */
  readonly afterDrawn: (run: () => void) => void;
  readonly random: () => number;
}

export interface ThemeTransitionController {
  run(target: ThemeName, options: ThemeChangeOptions): ThemeChangeResult;
  snapshot(): ThemeTransitionSnapshot;
  subscribe(listener: () => void): () => void;
}

const IDLE: ThemeTransitionSnapshot = { veils: [], flocks: [], changing: false };

export function createThemeTransitionController(deps: ThemeTransitionDeps): ThemeTransitionController {
  let state = IDLE;
  let nextId = 1;
  const listeners = new Set<() => void>();

  const publish = (next: ThemeTransitionSnapshot) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const setVeilPhase = (id: number, phase: VeilState['phase']) => ({
    ...state,
    veils: state.veils.map((v) => (v.id === id ? { ...v, phase } : v)),
  });

  const removeBat = (flockId: number, batId: number) => {
    const flocks = state.flocks
      .map((fl) => (fl.id === flockId ? { ...fl, bats: fl.bats.filter((b) => b.id !== batId) } : fl))
      .filter((fl) => fl.bats.length > 0);
    publish({ ...state, flocks });
  };

  const spawnBats = (width: number, height: number) => {
    const flockId = nextId++;
    const bats = batFlights(BAT_COUNT, width, height, deps.random).map((flight) => ({ id: nextId++, flight }));
    publish({ ...state, flocks: [...state.flocks, { id: flockId, bats }] });
    // `animationend` of `batfly` removes the bat: after its delay and its crossing.
    for (const bat of bats) {
      deps.schedule(() => removeBat(flockId, bat.id), bat.flight.delayMs + bat.flight.durationMs);
    }
  };

  return {
    run(target, { calm, width, height }) {
      if (deps.activeTheme() === target) return 'unchanged';
      if (state.changing) return 'ignored';
      if (calm) {
        deps.apply(target);
        return 'applied';
      }
      const kind = transitionKind(target);
      const veilId = nextId++;
      publish({ ...state, changing: true, veils: [...state.veils, { id: veilId, kind, phase: 'in' }] });
      deps.schedule(() => {
        deps.apply(target);
        // Drawing every screen in the new theme can hold the phone for a few seconds. Lifting the veil
        // and starting the bats and their timers once it is drawn, and not at the apply, keeps that
        // from eating the fade (the veil vanished at once) and the bats' crossing (they flew, unseen,
        // over the black veil).
        deps.afterDrawn(() => {
          publish({ ...setVeilPhase(veilId, 'out'), changing: false });
          if (kind === 'nightfall') spawnBats(width, height);
          deps.schedule(() => {
            publish({ ...state, veils: state.veils.filter((v) => v.id !== veilId) });
          }, VEIL_REMOVE_AFTER_APPLY_MS);
        });
      }, APPLY_AT_MS[kind]);
      return 'started';
    },
    snapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The app-wide controller: the theme store, `applyTheme`, JS timers and `Math.random`, as the Prototype. */
export const themeTransition: ThemeTransitionController = createThemeTransitionController({
  activeTheme: () => useThemeStore.getState().name,
  apply: (name) => {
    applyTheme(name);
  },
  schedule: (run, ms) => {
    setTimeout(run, ms);
  },
  // React renders the theme in a microtask after `apply`; a frame callback comes once the UI thread
  // is free again, and the second once the frame with the new theme has been drawn.
  afterDrawn: (run) => {
    requestAnimationFrame(() => requestAnimationFrame(run));
  },
  random: Math.random,
});
