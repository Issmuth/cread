/**
 * EAN-13 barcode scanning with the `expo-camera` system scanner (57.3, 80.1): Google code scanner on
 * Android, VisionKit `DataScannerViewController` on iOS 16+. Camera permission is asked at the
 * moment of use (80.2); a refusal returns `denied` so the screen can offer typing instead (57.4).
 *
 * The iOS scanner reports no event when the user swipes it away, so that scan stays pending until
 * the next `scanBarcode()` call, which settles it as `cancelled`. Android reports the cancel.
 */
import { Camera, CameraView, type ScanningResult } from 'expo-camera';
import { Platform } from 'react-native';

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

export type ScanResult = { kind: 'ok'; code: string } | Cancelled | Denied | Failed | Unavailable;

const EAN13 = /^\d{13}$/;

let settlePending: ((result: ScanResult) => void) | null = null;

/** Maps a `launchScanner` rejection: a cancel, a device without the scanner, or a failure. */
function rejectionResult(error: unknown): ScanResult {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  const text = `${code} ${error instanceof Error ? error.message : ''}`.toLowerCase();
  if (text.includes('cancel')) return CANCELLED;
  if (text.includes('unavailable') || text.includes('not available')) return UNAVAILABLE;
  return failed(error);
}

/** Whether this device has the scanner; where it has none (the web, 85.2) the control is hidden. */
export function scannerAvailable(): boolean {
  return isNativePlatform() && CameraView.isModernBarcodeScannerAvailable;
}

/** Opens the scanner and resolves with the first 13-digit EAN code it reads. */
export async function scanBarcode(): Promise<ScanResult> {
  if (!scannerAvailable()) return UNAVAILABLE;
  if (!(await askPermission(Camera.requestCameraPermissionsAsync))) return DENIED;
  settlePending?.(CANCELLED);

  return new Promise<ScanResult>((resolve) => {
    let done = false;
    const subscription = CameraView.onModernBarcodeScanned((event: ScanningResult) => {
      const code = event.data.trim();
      if (!EAN13.test(code)) return;
      settle({ kind: 'ok', code });
      if (Platform.OS === 'ios') CameraView.dismissScanner().catch(() => {});
    });
    function settle(result: ScanResult): void {
      if (done) return;
      done = true;
      subscription.remove();
      if (settlePending === settle) settlePending = null;
      resolve(result);
    }
    settlePending = settle;
    CameraView.launchScanner({ barcodeTypes: ['ean13'] }).catch((error: unknown) =>
      settle(rejectionResult(error))
    );
  });
}
