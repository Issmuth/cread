import { Camera, CameraView, PermissionStatus } from 'expo-camera';

import { scanBarcode } from './barcode';

type ScannerMock = {
  launchScanner: jest.Mock;
  dismissScanner: jest.Mock;
  __emitScan: (event: { type: string; data: string }) => void;
  __scanListenerCount: () => number;
};
const scanner = CameraView as unknown as ScannerMock;
const denied = { status: PermissionStatus.DENIED, granted: false, canAskAgain: false, expires: 'never' } as const;

/** Lets the wrapper reach `launchScanner` after its permission request. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => jest.clearAllMocks());

describe('scanBarcode', () => {
  it('asks for the camera, opens the EAN-13 scanner and returns the scanned ISBN', async () => {
    const result = scanBarcode();
    await settle();
    expect(Camera.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(scanner.launchScanner).toHaveBeenCalledWith({ barcodeTypes: ['ean13'] });
    scanner.__emitScan({ type: 'ean13', data: '9780141439846' });
    await expect(result).resolves.toEqual({ kind: 'ok', code: '9780141439846' });
    expect(scanner.dismissScanner).toHaveBeenCalledTimes(1);
    expect(scanner.__scanListenerCount()).toBe(0);
  });

  it('ignores reads that are not 13 digits', async () => {
    const result = scanBarcode();
    await settle();
    scanner.__emitScan({ type: 'ean13', data: 'not-a-code' });
    scanner.__emitScan({ type: 'ean13', data: '9780141439846' });
    await expect(result).resolves.toEqual({ kind: 'ok', code: '9780141439846' });
  });

  it('returns denied without opening the scanner when camera access is refused', async () => {
    jest.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValueOnce(denied);
    await expect(scanBarcode()).resolves.toEqual({ kind: 'denied' });
    expect(scanner.launchScanner).not.toHaveBeenCalled();
  });

  it('maps a cancelled scanner to cancelled', async () => {
    scanner.launchScanner.mockRejectedValueOnce(
      Object.assign(new Error('Barcode scanning was cancelled'), { code: 'ERR_BARCODE_SCANNING_CANCELLED' })
    );
    await expect(scanBarcode()).resolves.toEqual({ kind: 'cancelled' });
    expect(scanner.__scanListenerCount()).toBe(0);
  });

  it('settles a scan left open as cancelled when a new scan starts', async () => {
    const first = scanBarcode();
    await settle();
    const second = scanBarcode();
    await expect(first).resolves.toEqual({ kind: 'cancelled' });
    await settle();
    scanner.__emitScan({ type: 'ean13', data: '9780141439846' });
    await expect(second).resolves.toMatchObject({ kind: 'ok' });
  });
});
