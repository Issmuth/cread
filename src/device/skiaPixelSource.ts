/**
 * The Skia `PixelSource` for the Spine_Colourist (15.1, 15.9, 15.11, 15.13, design D3).
 *
 * `sample(uri)` takes the uncropped picture the user took or picked, in its own format (JPEG, PNG or
 * HEIC), and returns the 64 × 96 sample of its 4 %–96 % by 3 %–97 % window, as
 * `g.drawImage(img,w*.04,h*.03,w*.92,h*.94,0,0,W,H)` in `coverColours()` (app.js line 81).
 *
 * 1. Downscaled decode: the platform decoder (`expo-image-manipulator`, which also reads HEIC) decodes
 *    the picture at most `SAMPLE_DECODE_MAX` px on its long side and writes it losslessly as PNG.
 *    The window is a fraction of the image, so it covers the same part of the picture at any scale.
 * 2. Skia decodes that PNG (or, when step 1 is not possible, the original file), draws the window
 *    into a 64 × 96 raster surface and reads the RGBA pixels back.
 * Anything that cannot be decoded resolves to `null`, which the colourist turns into "no colours".
 */
import {
  AlphaType,
  ColorType,
  FilterMode,
  MipmapMode,
  Skia,
  type SkData,
} from '@shopify/react-native-skia';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import {
  SAMPLE_HEIGHT,
  SAMPLE_WIDTH,
  sampleWindow,
  type PixelSource,
  type RGBAImage,
} from '@/engines/pixelSource';

/** Long side the picture is decoded at: over 10 source pixels per sample pixel on the 96 px side. */
export const SAMPLE_DECODE_MAX = 1024;

/** A file the platform decoder wrote, with a way to remove it once read. */
export type DecodedCopy = { uri: string; dispose: () => void };

export interface SkiaPixelSourceDeps {
  /** Decodes `uri` downscaled and writes a PNG copy, or resolves to `null` when it cannot. */
  downscale: (uri: string) => Promise<DecodedCopy | null>;
  /** Reads the encoded bytes at `uri` for Skia. */
  load: (uri: string) => Promise<SkData>;
}

/**
 * Decodes encoded image bytes with Skia and returns the 64 × 96 sample of `sampleWindow`,
 * or `null` when Skia cannot decode them.
 */
export function sampleEncoded(data: SkData): RGBAImage | null {
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (image === null) return null;
  const surface = Skia.Surface.Make(SAMPLE_WIDTH, SAMPLE_HEIGHT);
  if (surface === null) return null;
  try {
    const win = sampleWindow(image.width(), image.height());
    surface
      .getCanvas()
      .drawImageRectOptions(
        image,
        Skia.XYWHRect(win.x, win.y, win.width, win.height),
        Skia.XYWHRect(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT),
        // A 2D canvas `drawImage` at its default `imageSmoothingQuality` ('low') filters bilinearly
        // without mipmaps.
        FilterMode.Linear,
        MipmapMode.None
      );
    surface.flush();
    const pixels = surface.makeImageSnapshot().readPixels(0, 0, {
      width: SAMPLE_WIDTH,
      height: SAMPLE_HEIGHT,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Unpremul,
    });
    if (!(pixels instanceof Uint8Array) || pixels.length < SAMPLE_WIDTH * SAMPLE_HEIGHT * 4) {
      return null;
    }
    return { width: SAMPLE_WIDTH, height: SAMPLE_HEIGHT, data: pixels };
  } finally {
    surface.dispose();
    image.dispose();
  }
}

async function downscaleWithManipulator(uri: string): Promise<DecodedCopy | null> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: SAMPLE_DECODE_MAX,
    maxHeight: SAMPLE_DECODE_MAX,
  });
  try {
    const ref = await context.renderAsync();
    try {
      const saved = await ref.saveAsync({ format: SaveFormat.PNG });
      return {
        uri: saved.uri,
        dispose: () => {
          if (!saved.uri.startsWith('file:')) return;
          try {
            new File(saved.uri).delete();
          } catch {
            // A cache file left behind is cleared with the cache.
          }
        },
      };
    } finally {
      ref.release();
    }
  } finally {
    context.release();
  }
}

const defaultDeps: SkiaPixelSourceDeps = {
  downscale: downscaleWithManipulator,
  load: (uri) => Skia.Data.fromURI(uri),
};

async function sampleUri(uri: string, load: SkiaPixelSourceDeps['load']): Promise<RGBAImage | null> {
  try {
    return sampleEncoded(await load(uri));
  } catch {
    return null;
  }
}

export function createSkiaPixelSource(deps: SkiaPixelSourceDeps = defaultDeps): PixelSource {
  return {
    async sample(uri) {
      let copy: DecodedCopy | null = null;
      try {
        copy = await deps.downscale(uri);
      } catch {
        copy = null;
      }
      if (copy !== null) {
        try {
          const sample = await sampleUri(copy.uri, deps.load);
          if (sample !== null) return sample;
        } finally {
          copy.dispose();
        }
      }
      // No downscaled copy: Skia decodes the original JPEG or PNG at full size.
      return sampleUri(uri, deps.load);
    },
  };
}

/** The app-wide Skia `PixelSource`. */
export const skiaPixelSource: PixelSource = createSkiaPixelSource();
