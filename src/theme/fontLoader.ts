/**
 * Font_Loader core (Requirements 6.1, 6.3, 6.7, 6.10). Pure: no React Native or expo-font import;
 * the shell (`useFontsReady.ts`) supplies the function that loads one face.
 *
 * Every bundled face loads on its own under its registered name (`Orbitron-700`), so one bad file
 * fails only that face. A face that rejects, or has not loaded when the shared 5 s deadline passes,
 * counts as failed: it gets one warning naming its family, weight and style, and text that uses it
 * falls back to the platform default font at the same weight and style (see `textStyle.ts`).
 */
import { BUNDLED_FACES, type BundledFace } from './fonts';

/** 6.7, 6.10: a face not loaded 5 s after the start counts as failed. */
export const FONT_LOAD_TIMEOUT_MS = 5000;

export type FaceFailure = 'error' | 'timeout';

export interface FailedFace {
  readonly face: BundledFace;
  readonly reason: FaceFailure;
}

export interface FontLoadReport {
  /** Registered names of the faces that loaded in time. */
  readonly loaded: readonly string[];
  readonly failed: readonly FailedFace[];
}

/** Schedules `run` after `ms`; returns a function that cancels it. */
export type Schedule = (run: () => void, ms: number) => () => void;

export interface LoadFacesOptions {
  readonly faces?: readonly BundledFace[];
  readonly timeoutMs?: number;
  readonly warn?: (message: string) => void;
  readonly schedule?: Schedule;
}

const defaultSchedule: Schedule = (run, ms) => {
  const id = setTimeout(run, ms);
  return () => clearTimeout(id);
};

/** The one warning for a failed face (6.10), e.g. `Orbitron 700 normal`. */
export function faceWarning({ face, reason }: FailedFace, timeoutMs = FONT_LOAD_TIMEOUT_MS): string {
  const why = reason === 'timeout' ? `did not load within ${timeoutMs / 1000} s` : 'failed to load';
  return `[fonts] ${face.family} ${face.weight} ${face.style} ${why}; using the platform font at the same weight and style.`;
}

/**
 * Loads every face with `loadFace(name)` and settles when each face has loaded, failed or passed
 * the deadline, whichever comes first. Never rejects.
 */
export function loadFaces(
  loadFace: (name: string) => Promise<void>,
  { faces = BUNDLED_FACES, timeoutMs = FONT_LOAD_TIMEOUT_MS, warn = console.warn, schedule = defaultSchedule }: LoadFacesOptions = {},
): Promise<FontLoadReport> {
  return new Promise((resolve) => {
    const outcome = new Map<string, FaceFailure | 'loaded'>();
    let done = false;
    let cancel: () => void = () => undefined;

    const finish = () => {
      if (done) return;
      done = true;
      cancel();
      const loaded: string[] = [];
      const failed: FailedFace[] = [];
      for (const face of faces) {
        const result = outcome.get(face.name) ?? 'timeout';
        if (result === 'loaded') loaded.push(face.name);
        else failed.push({ face, reason: result });
      }
      failed.forEach((f) => warn(faceWarning(f, timeoutMs)));
      resolve({ loaded, failed });
    };

    const settle = (name: string, result: FaceFailure | 'loaded') => {
      if (done || outcome.has(name)) return;
      outcome.set(name, result);
      if (outcome.size === faces.length) finish();
    };

    if (faces.length === 0) {
      finish();
      return;
    }
    cancel = schedule(finish, timeoutMs);
    for (const face of faces) {
      let pending: Promise<void>;
      try {
        pending = loadFace(face.name);
      } catch {
        settle(face.name, 'error');
        continue;
      }
      pending.then(
        () => settle(face.name, 'loaded'),
        () => settle(face.name, 'error'),
      );
    }
  });
}

/* ------------------------------------------------------------------------------------------------
 * Loaded-faces registry: the Font_Loader's result, read by text styles to pick the fallback.
 * ---------------------------------------------------------------------------------------------- */

export interface FontRegistrySnapshot {
  /** True once every face has loaded, failed or timed out. */
  readonly ready: boolean;
  /** Registered names of faces that failed; text in them uses the platform font (6.7). */
  readonly failed: ReadonlySet<string>;
}

const EMPTY: ReadonlySet<string> = new Set();
let snapshot: FontRegistrySnapshot = { ready: false, failed: EMPTY };
const listeners = new Set<() => void>();

export function fontRegistrySnapshot(): FontRegistrySnapshot {
  return snapshot;
}

export function subscribeFontRegistry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Records a finished load. The snapshot object is replaced, so `useSyncExternalStore` sees it. */
export function recordFontLoad(report: FontLoadReport): void {
  snapshot = { ready: true, failed: new Set(report.failed.map((f) => f.face.name)) };
  listeners.forEach((listener) => listener());
}

/** Test helper: back to "not loaded yet". */
export function resetFontRegistry(): void {
  snapshot = { ready: false, failed: EMPTY };
  listeners.forEach((listener) => listener());
}
