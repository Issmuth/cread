/**
 * The Kept_Photo: the one 192 × 192 face photo kept on the device (22.7, 22.8, 22.12, 22.13).
 * Its file URI lives in the `ui` store (`keptPhotoPath`). Saving a new one replaces the earlier
 * file; taking it off deletes the file. Each save gets a new file name so an image cache never
 * shows the earlier face.
 */
import { File } from 'expo-file-system';

import { useUiStore } from '@/state/ui';

import { keepInDocuments } from './crops';
import { failed, isNativePlatform, type Failed } from './results';

export const KEPT_PHOTO_DIR = 'kept-photo';

export type KeptPhotoResult = { kind: 'ok'; path: string } | Failed;

function deleteFile(uri: string): void {
  if (!uri.startsWith('file:')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A file that cannot be removed is left behind; the store no longer points at it.
  }
}

/**
 * Makes the 192 × 192 crop at `uri` (from `cropToSquare192`) the Kept_Photo, moving it into the
 * document directory and deleting any earlier Kept_Photo (22.7).
 */
export async function saveKeptPhoto(uri: string): Promise<KeptPhotoResult> {
  try {
    const path = isNativePlatform()
      ? await keepInDocuments(uri, KEPT_PHOTO_DIR, `face-${Date.now()}.jpg`)
      : uri;
    const previous = useUiStore.getState().keptPhotoPath;
    useUiStore.getState().update({ keptPhotoPath: path });
    if (previous !== null && previous !== path) deleteFile(previous);
    return { kind: 'ok', path };
  } catch (error) {
    return failed(error);
  }
}

/** Deletes the Kept_Photo from the device ("take it off", 22.13). Safe to call when none is kept. */
export function deleteKeptPhoto(): void {
  const previous = useUiStore.getState().keptPhotoPath;
  if (previous === null) return;
  useUiStore.getState().update({ keptPhotoPath: null });
  deleteFile(previous);
}
