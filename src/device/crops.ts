/**
 * The two photo crops of `app.js` with `expo-image-manipulator` (80.1):
 * - the face photo, a 192 × 192 square (22.7, `readPhoto`, app.js line 289);
 * - the own-book cover, a centred 2 : 3 cut scaled to 240 × 360 (57.8, app.js line 484).
 * Both are JPEG at quality 0.86. The crop maths is the pure `src/engines/crop.ts`.
 * On iOS and Android the result is a file in the app's document directory; on web it is a data URI.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

import {
  COVER_PHOTO_SIZE,
  coverCropRect,
  FACE_PHOTO_SIZE,
  PHOTO_JPEG_QUALITY,
  squareCropRect,
  type CropRect,
} from '@/engines/crop';

import { failed, isNativePlatform, type Failed } from './results';

export type CropResult = { kind: 'ok'; uri: string } | Failed;

/**
 * Longest side the source is decoded at before cutting. The image is downsampled while decoding, so
 * a large camera photo never sits in memory at full size; 2048 px stays far above both outputs.
 */
export const CROP_DECODE_MAX = 2048;

/** Folder, under the document directory, that keeps cover crops between launches. */
export const COVER_DIR = 'covers';

type Size = { width: number; height: number };
type ManipulatorRect = { originX: number; originY: number; width: number; height: number };

/**
 * Whole-pixel version of a crop rectangle inside a `width` × `height` image: the origin rounds to the
 * nearest pixel and the size is kept inside the image, at least 1 pixel each way.
 */
export function toPixelRect(rect: CropRect, width: number, height: number): ManipulatorRect {
  const originX = Math.min(Math.max(Math.round(rect.x), 0), width - 1);
  const originY = Math.min(Math.max(Math.round(rect.y), 0), height - 1);
  return {
    originX,
    originY,
    width: Math.max(1, Math.min(Math.round(rect.width), width - originX)),
    height: Math.max(1, Math.min(Math.round(rect.height), height - originY)),
  };
}

async function cropAndScale(
  uri: string,
  cropRect: (w: number, h: number) => CropRect,
  size: Size
): Promise<{ uri: string; base64?: string }> {
  const refs: { release(): void }[] = [];
  try {
    const loader = ImageManipulator.manipulate(uri, {
      maxWidth: CROP_DECODE_MAX,
      maxHeight: CROP_DECODE_MAX,
    });
    refs.push(loader);
    const source: ImageRef = await loader.renderAsync();
    refs.push(source);
    const context = ImageManipulator.manipulate(source);
    refs.push(context);
    context.crop(toPixelRect(cropRect(source.width, source.height), source.width, source.height));
    context.resize(size);
    const output = await context.renderAsync();
    refs.push(output);
    return await output.saveAsync({
      format: SaveFormat.JPEG,
      compress: PHOTO_JPEG_QUALITY,
      base64: !isNativePlatform(),
    });
  } finally {
    for (const ref of refs.reverse()) {
      try {
        ref.release();
      } catch {
        // Already released.
      }
    }
  }
}

/** On the web there is no file to keep: the crop becomes a data URI, which survives a reload. */
function webUri(saved: { uri: string; base64?: string }): string {
  return saved.base64 === undefined ? saved.uri : `data:image/jpeg;base64,${saved.base64}`;
}

/** Moves a file the manipulator wrote to the cache into `folder` under the document directory. */
export async function keepInDocuments(uri: string, folder: string, name: string): Promise<string> {
  const dir = new Directory(Paths.document, folder);
  dir.create({ idempotent: true, intermediates: true });
  const target = new File(dir, name);
  const file = new File(uri);
  await file.move(target, { overwrite: true });
  return target.uri;
}

/**
 * Crops a picture to the 192 × 192 face photo (22.7). The result is still a cache file; hand it to
 * `saveKeptPhoto` to make it the Kept_Photo.
 */
export async function cropToSquare192(uri: string): Promise<CropResult> {
  try {
    const saved = await cropAndScale(uri, squareCropRect, {
      width: FACE_PHOTO_SIZE,
      height: FACE_PHOTO_SIZE,
    });
    return { kind: 'ok', uri: isNativePlatform() ? saved.uri : webUri(saved) };
  } catch (error) {
    return failed(error);
  }
}

/**
 * Crops a picture to the 240 × 360 own-book cover (57.8) and keeps it in the document directory,
 * so the book's picture is still there after the app restarts (57.10).
 */
export async function cropToCover240x360(uri: string): Promise<CropResult> {
  try {
    const saved = await cropAndScale(uri, coverCropRect, COVER_PHOTO_SIZE);
    if (!isNativePlatform()) return { kind: 'ok', uri: webUri(saved) };
    return { kind: 'ok', uri: await keepInDocuments(saved.uri, COVER_DIR, `cover-${Date.now()}.jpg`) };
  } catch (error) {
    return failed(error);
  }
}
