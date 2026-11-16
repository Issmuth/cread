/**
 * Font_Loader shell (6.1, 6.3, 6.7, 6.10): loads every bundled face at run time with
 * `expo-font`'s `loadAsync`, one face per call under its registered name, so each face can fail or
 * time out on its own. Embedding through the `expo-font` config plugin is not used: on iOS it
 * registers a file under the family name inside the file (`Orbitron`), not under the per-face name
 * the text style tokens use (`Orbitron-700`).
 *
 * `startFontLoading()` is idempotent; the root layout calls it at import so the 5 s budget counts
 * from app start. `useFontsReady()` is true once every face has loaded, failed or timed out; it is
 * one input of the root layout's splash gate.
 */
import { loadAsync } from 'expo-font';
import { useEffect, useSyncExternalStore } from 'react';

import { FONT_ASSETS, type BundledFontName } from './fontAssets';
import {
    fontRegistrySnapshot,
    loadFaces,
    recordFontLoad,
    subscribeFontRegistry,
    type FontLoadReport,
} from './fontLoader';

let loading: Promise<FontLoadReport> | null = null;

const isBundledName = (name: string): name is BundledFontName => name in FONT_ASSETS;

function loadFace(name: string): Promise<void> {
  if (!isBundledName(name)) return Promise.reject(new Error(`No font file for ${name}`));
  return loadAsync({ [name]: FONT_ASSETS[name] });
}

/** Starts loading the bundled faces once; later calls return the same promise. Never rejects. */
export function startFontLoading(): Promise<FontLoadReport> {
  if (loading === null) {
    loading = loadFaces(loadFace).then((report) => {
      recordFontLoad(report);
      return report;
    });
  }
  return loading;
}

const readyOf = () => fontRegistrySnapshot().ready;
const failedOf = () => fontRegistrySnapshot().failed;

/** True once every bundled face has loaded, failed or passed the 5 s deadline. */
export function useFontsReady(): boolean {
  useEffect(() => {
    void startFontLoading();
  }, []);
  return useSyncExternalStore(subscribeFontRegistry, readyOf, readyOf);
}

/** Registered names of the faces that failed to load; text in them uses the platform font (6.7). */
export function useFailedFaces(): ReadonlySet<string> {
  return useSyncExternalStore(subscribeFontRegistry, failedOf, failedOf);
}
