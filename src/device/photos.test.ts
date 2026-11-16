import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { pickPhoto, takePhoto } from './photos';

const picker = jest.mocked(ImagePicker);
const denied = {
  status: ImagePicker.PermissionStatus.DENIED,
  granted: false,
  canAskAgain: false,
  expires: 'never',
} as const;
const asset = { uri: 'file:///DCIM/cover.heic', width: 3024, height: 4032, assetId: null };

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('pickPhoto', () => {
  it('returns the uncropped picture the user picked, asking no permission', async () => {
    picker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: false, assets: [asset] });
    await expect(pickPhoto()).resolves.toEqual({
      kind: 'ok',
      picture: { uri: asset.uri, width: 3024, height: 4032 },
    });
    expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: 'images', allowsEditing: false, quality: 1 })
    );
  });

  it('reports a closed picker as cancelled', async () => {
    await expect(pickPhoto()).resolves.toEqual({ kind: 'cancelled' });
  });

  it('reports a picker error as failed instead of throwing', async () => {
    picker.launchImageLibraryAsync.mockRejectedValueOnce(new Error('busy'));
    await expect(pickPhoto()).resolves.toMatchObject({ kind: 'failed' });
  });
});

describe('takePhoto', () => {
  it('asks for the camera at the moment of use and returns the picture', async () => {
    picker.launchCameraAsync.mockResolvedValueOnce({ canceled: false, assets: [asset] });
    await expect(takePhoto()).resolves.toMatchObject({ kind: 'ok' });
    expect(picker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(picker.launchCameraAsync).toHaveBeenCalledWith(
      expect.objectContaining({ cameraType: 'back' })
    );
  });

  it('returns denied without opening the camera when access is refused', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce(denied);
    await expect(takePhoto()).resolves.toEqual({ kind: 'denied' });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('is unavailable on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await expect(takePhoto()).resolves.toEqual({ kind: 'unavailable' });
    expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });
});
