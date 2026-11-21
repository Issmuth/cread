/**
 * Picking and taking pictures with `expo-image-picker` (80.1): the face photo and the profile photo
 * come from the library, the own-book cover from the library or the back camera (`#addown` in
 * index.html: `accept="image/*"`, and `capture="environment"` for "Take a picture").
 * The picture comes back uncropped; the crops are `crops.ts` and the Spine colours read the
 * uncropped file through `skiaPixelSource.ts` (15.13, 57.8).
 */
import * as ImagePicker from 'expo-image-picker';

import {
  askPermission,
  CANCELLED,
  DENIED,
  failed,
  isNativePlatform,
  UNAVAILABLE,
  type Cancelled,
  type Denied,
  type Failed,
  type Unavailable,
} from './results';

/** An uncropped picture on the device, in its own format (JPEG, PNG or HEIC). */
export type Picture = { uri: string; width: number; height: number };

export type PictureResult =
  | { kind: 'ok'; picture: Picture }
  | Cancelled
  | Denied
  | Failed
  | Unavailable;

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  allowsEditing: false,
  allowsMultipleSelection: false,
  // Keep the original pixels: the crops and the Spine_Colourist read the picture as taken.
  quality: 1,
  exif: false,
  base64: false,
};

function toResult(result: ImagePicker.ImagePickerResult): PictureResult {
  if (result.canceled) return CANCELLED;
  const asset = result.assets[0];
  if (asset === undefined) return CANCELLED;
  return { kind: 'ok', picture: { uri: asset.uri, width: asset.width, height: asset.height } };
}

export interface PickOptions {
  /**
   * Let the User frame the picture in the system's square crop before it comes back (the face photo).
   * The crop is the User's own framing, so the pixels kept are the ones they chose.
   */
  readonly square?: boolean;
}

/**
 * Opens the system photo picker. The system picker needs no library permission, so none is asked;
 * a picker that cannot open reports `failed`.
 */
export async function pickPhoto({ square = false }: PickOptions = {}): Promise<PictureResult> {
  const options: ImagePicker.ImagePickerOptions = square ? { ...OPTIONS, allowsEditing: true, aspect: [1, 1] } : OPTIONS;
  try {
    return toResult(await ImagePicker.launchImageLibraryAsync(options));
  } catch (error) {
    return failed(error);
  }
}

/** Whether this device has a camera to take a picture with; the web has none (85.2). */
export function cameraAvailable(): boolean {
  return isNativePlatform();
}

/**
 * Asks for the camera at the moment of use (80.2) and takes one picture with the back camera.
 * On web there is no camera to ask for, so the result is `unavailable` and the control is hidden.
 */
export async function takePhoto(): Promise<PictureResult> {
  if (!cameraAvailable()) return UNAVAILABLE;
  if (!(await askPermission(ImagePicker.requestCameraPermissionsAsync))) return DENIED;
  try {
    return toResult(
      await ImagePicker.launchCameraAsync({ ...OPTIONS, cameraType: ImagePicker.CameraType.back })
    );
  } catch (error) {
    return failed(error);
  }
}
