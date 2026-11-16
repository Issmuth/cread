import { Skia } from '@shopify/react-native-skia';
import { render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import Storage from 'expo-sqlite/kv-store';
import fc from 'fast-check';
import { Text } from 'react-native';

import { DEMO_DATE } from '../demoDate';

describe('Test_Suite setup', () => {
  test('the clock is pinned to the Demo_Date, Tuesday 13 April 2027 at 09:41 local time', () => {
    const now = new Date();
    expect(now.getTime()).toBe(DEMO_DATE.getTime());
    expect([now.getFullYear(), now.getMonth(), now.getDate()]).toEqual([2027, 3, 13]);
    expect(now.getDay()).toBe(2);
    expect([now.getHours(), now.getMinutes()]).toEqual([9, 41]);
  });

  test('kv-store is in memory and starts empty', () => {
    expect(Storage.getAllKeysSync()).toEqual([]);
    Storage.setItemSync('k', 'v');
    expect(Storage.getItemSync('k')).toBe('v');
  });

  test('kv-store is cleared between tests', () => {
    expect(Storage.getItemSync('k')).toBeNull();
  });

  test('kv-store async writes are visible to sync reads', async () => {
    await Storage.setItemAsync('streak', '14');
    expect(Storage.getItemSync('streak')).toBe('14');
  });

  test('fast-check is available', () => {
    expect(fc.sample(fc.integer({ min: 1, max: 3 }), 5)).toHaveLength(5);
  });

  test('device modules are mocked at the module boundary', async () => {
    await Clipboard.setStringAsync('cread://invite/abc');
    expect(await Clipboard.getStringAsync()).toBe('cread://invite/abc');
    expect((await ImagePicker.launchImageLibraryAsync()).canceled).toBe(true);
    Speech.speak('garret');
    expect(Speech.speak).toHaveBeenCalledWith('garret');
  });

  test('Skia is mocked with a working CanvasKit API', () => {
    const path = Skia.Path.Line({ x: 0, y: 0 }, { x: 10, y: 4 });
    expect(path.getBounds().width).toBe(10);
  });

  test('React Native Testing Library renders', async () => {
    await render(<Text>smoke</Text>);
    expect(screen.getByText('smoke')).toBeTruthy();
  });
});
