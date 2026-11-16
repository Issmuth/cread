/**
 * Module-boundary mocks for the Device_Services used in tests (81.4): camera,
 * image picker, speech and clipboard. Each returns plain, deterministic values;
 * a test can override any function with `jest.mocked(fn).mockResolvedValueOnce`.
 */
import type { ReactNode } from 'react';

const PermissionStatus = {
  GRANTED: 'granted',
  DENIED: 'denied',
  UNDETERMINED: 'undetermined',
} as const;

const grantedPermission = {
  status: PermissionStatus.GRANTED,
  granted: true,
  canAskAgain: true,
  expires: 'never',
} as const;

function permissionHook() {
  return jest.fn(() => [
    grantedPermission,
    jest.fn(async () => grantedPermission),
    jest.fn(async () => grantedPermission),
  ]);
}

export function createCameraModule() {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  function CameraView(props: { children?: ReactNode; testID?: string }) {
    return createElement(View, { testID: props.testID ?? 'camera-view' }, props.children);
  }
  // The system scanner: `__emitScan` plays a scanned code to the `onModernBarcodeScanned` listeners.
  const scanListeners = new Set<(event: { type: string; data: string }) => void>();
  Object.assign(CameraView, {
    isModernBarcodeScannerAvailable: true,
    launchScanner: jest.fn(async () => {}),
    dismissScanner: jest.fn(async () => {}),
    onModernBarcodeScanned: jest.fn((listener: (event: { type: string; data: string }) => void) => {
      scanListeners.add(listener);
      return { remove: () => scanListeners.delete(listener) };
    }),
    __emitScan: (event: { type: string; data: string }) =>
      [...scanListeners].forEach((listener) => listener(event)),
    __scanListenerCount: () => scanListeners.size,
  });
  const getCameraPermissionsAsync = jest.fn(async () => grantedPermission);
  const requestCameraPermissionsAsync = jest.fn(async () => grantedPermission);
  const getMicrophonePermissionsAsync = jest.fn(async () => grantedPermission);
  const requestMicrophonePermissionsAsync = jest.fn(async () => grantedPermission);
  const scanFromURLAsync = jest.fn(async () => []);
  return {
    __esModule: true,
    CameraView,
    PermissionStatus,
    useCameraPermissions: permissionHook(),
    useMicrophonePermissions: permissionHook(),
    getCameraPermissionsAsync,
    requestCameraPermissionsAsync,
    getMicrophonePermissionsAsync,
    requestMicrophonePermissionsAsync,
    scanFromURLAsync,
    Camera: {
      getCameraPermissionsAsync,
      requestCameraPermissionsAsync,
      getMicrophonePermissionsAsync,
      requestMicrophonePermissionsAsync,
      scanFromURLAsync,
    },
  };
}

export function createImagePickerModule() {
  const canceled = { canceled: true, assets: null };
  return {
    __esModule: true,
    PermissionStatus,
    CameraType: { back: 'back', front: 'front' },
    getCameraPermissionsAsync: jest.fn(async () => grantedPermission),
    getMediaLibraryPermissionsAsync: jest.fn(async () => grantedPermission),
    requestCameraPermissionsAsync: jest.fn(async () => grantedPermission),
    requestMediaLibraryPermissionsAsync: jest.fn(async () => grantedPermission),
    useCameraPermissions: permissionHook(),
    useMediaLibraryPermissions: permissionHook(),
    getPendingResultAsync: jest.fn(async () => null),
    launchCameraAsync: jest.fn(async () => canceled),
    launchImageLibraryAsync: jest.fn(async () => canceled),
  };
}

export function createSpeechModule() {
  return {
    __esModule: true,
    VoiceQuality: { Default: 'Default', Enhanced: 'Enhanced' },
    speak: jest.fn(),
    stop: jest.fn(async () => {}),
    pause: jest.fn(async () => {}),
    resume: jest.fn(async () => {}),
    isSpeakingAsync: jest.fn(async () => false),
    getAvailableVoicesAsync: jest.fn(async () => []),
    maxSpeechInputLength: Number.MAX_VALUE,
  };
}

export function createClipboardModule() {
  // The clipboard keeps the last string set, so a copy-then-read test works.
  let text = '';
  return {
    __esModule: true,
    ContentType: { PLAIN_TEXT: 'plain-text', HTML: 'html', IMAGE: 'image', URL: 'url' },
    setStringAsync: jest.fn(async (value: string) => {
      text = value;
      return true;
    }),
    getStringAsync: jest.fn(async () => text),
    hasStringAsync: jest.fn(async () => text.length > 0),
    setUrlAsync: jest.fn(async (value: string) => {
      text = value;
    }),
    getUrlAsync: jest.fn(async () => (text.length > 0 ? text : null)),
    hasUrlAsync: jest.fn(async () => text.length > 0),
    setImageAsync: jest.fn(async () => {}),
    getImageAsync: jest.fn(async () => null),
    hasImageAsync: jest.fn(async () => false),
    addClipboardListener: jest.fn(() => ({ remove: jest.fn() })),
    removeClipboardListener: jest.fn(),
    isPasteButtonAvailable: false,
    ClipboardPasteButton: () => null,
    __reset: () => {
      text = '';
    },
  };
}
