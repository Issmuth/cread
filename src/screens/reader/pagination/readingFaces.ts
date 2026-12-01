/**
 * The reading typefaces as Skia faces, loaded once for the app and kept (device review, 30 Nov: "the
 * text doesn't use its horizontal space every time"). `useFont` loaded the face again on every
 * Reader_Screen visit, and until it came the page was laid out with the wide stand-in widths, so the
 * first pages of a visit could be set narrow. Here a face loads once, from the first reader module
 * load, and a later visit has it at once.
 */
import { Skia, type SkTypeface } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image, Platform } from 'react-native';

import type { AidTypeface } from '@/state/aids';
import { FONT_ASSETS, type BundledFontName } from '@/theme/fontAssets';

const FACE_FILE: Readonly<Record<AidTypeface, BundledFontName>> = {
  literata: 'Literata-400',
  atkinson: 'AtkinsonHyperlegible-400',
  lexend: 'Lexend-400',
};

const loaded = new Map<AidTypeface, SkTypeface>();
const loading = new Map<AidTypeface, Promise<SkTypeface | null>>();

/** Skia has no fonts on the web build: the stand-in widths measure there. */
export const MEASURES_WITH_SKIA = Platform.OS !== 'web';

/** The face if it has loaded. */
export function readingFaceNow(face: AidTypeface): SkTypeface | null {
  return loaded.get(face) ?? null;
}

/** Loads the face once; later calls share the load. Null when it cannot load. */
export function loadReadingFace(face: AidTypeface): Promise<SkTypeface | null> {
  const have = loaded.get(face);
  if (have !== undefined) return Promise.resolve(have);
  const pending = loading.get(face);
  if (pending !== undefined) return pending;
  if (!MEASURES_WITH_SKIA) return Promise.resolve(null);
  const asset = FONT_ASSETS[FACE_FILE[face]];
  const uri = typeof asset === 'string' ? asset : Image.resolveAssetSource(asset)?.uri;
  if (uri === undefined) return Promise.resolve(null);
  const load = Skia.Data.fromURI(uri)
    .then((data) => {
      const typeface = Skia.Typeface.MakeFreeTypeFaceFromData(data);
      if (typeface !== null) loaded.set(face, typeface);
      return typeface;
    })
    .catch(() => null)
    .finally(() => loading.delete(face));
  loading.set(face, load);
  return load;
}

/** Starts loading every reading face, so the Reader_Screen finds them ready. */
export function preloadReadingFaces(): void {
  if (!MEASURES_WITH_SKIA) return;
  for (const face of Object.keys(FACE_FILE) as AidTypeface[]) void loadReadingFace(face);
}

/** How long the reader waits for a face before laying out with the stand-in widths. */
let faceWaitMs = 1500;

/** Tests (Skia is mocked and has no faces) lay out at once with `0`. */
export function setFaceWait(ms: number): void {
  faceWaitMs = ms;
}

/**
 * The face for `face`, and whether the page may be laid out: once the face is in, or once it failed
 * or took longer than the wait (1.5 s) (then the stand-in measures, and the face lays it out again
 * when it comes).
 */
export function useReadingFace(face: AidTypeface): {
  readonly typeface: SkTypeface | null;
  readonly ready: boolean;
} {
  const [, setTick] = useState(0);
  const [waited, setWaited] = useState(false);
  const typeface = readingFaceNow(face);
  useEffect(() => {
    if (typeface !== null || !MEASURES_WITH_SKIA || faceWaitMs === 0) return;
    let live = true;
    const timer = setTimeout(() => live && setWaited(true), faceWaitMs);
    void loadReadingFace(face).then((tf) => {
      if (!live) return;
      if (tf === null) setWaited(true);
      else setTick((n) => n + 1);
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [face, typeface]);
  return {
    typeface,
    ready: typeface !== null || waited || !MEASURES_WITH_SKIA || faceWaitMs === 0,
  };
}
