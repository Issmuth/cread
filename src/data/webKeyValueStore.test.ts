/**
 * The web build's fallbacks (85.1, 85.2): the Local_Store on the browser's storage, in memory where
 * there is none, and a bundled image's size read without `Image.resolveAssetSource`.
 */
import { Image, type ImageSourcePropType } from 'react-native';

import { bundledImageSize } from '@/components/shelf/bundledImageSize';

import { createWebKeyValueStore } from './sqliteKeyValueStore.web';

function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (i) => [...items.keys()][i] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

describe('createWebKeyValueStore', () => {
  it('reads and writes the browser storage, sync and async', async () => {
    const storage = fakeStorage();
    const store = createWebKeyValueStore(storage);
    store.setItemSync('theme', 'spooky');
    expect(storage.getItem('theme')).toBe('spooky');
    await store.setItem('graph', '{}');
    expect(await store.getItem('graph')).toBe('{}');
    await store.removeItem('graph');
    expect(store.getItemSync('graph')).toBeNull();
  });

  it('keeps the data in memory where there is no browser storage', async () => {
    const store = createWebKeyValueStore(null);
    store.setItemSync('theme', 'day');
    expect(await store.getItem('theme')).toBe('day');
  });
});

describe('bundledImageSize', () => {
  // the web build's Image, which has no resolveAssetSource
  const image = Image as { resolveAssetSource?: typeof Image.resolveAssetSource };
  const resolve = Image.resolveAssetSource;
  afterEach(() => {
    image.resolveAssetSource = resolve;
    jest.restoreAllMocks();
  });

  it('asks the native asset lookup where there is one', () => {
    jest.spyOn(Image, 'resolveAssetSource').mockReturnValue({ uri: 'cover.png', width: 240, height: 360, scale: 1 });
    expect(bundledImageSize(7)).toEqual({ width: 240, height: 360 });
  });

  it('reads the web build\'s { uri, width, height } where there is none', () => {
    delete image.resolveAssetSource;
    const web = { uri: '/assets/cover.png', width: 240, height: 360 } as ImageSourcePropType;
    expect(bundledImageSize(web)).toEqual({ width: 240, height: 360 });
    expect(bundledImageSize(7)).toBeUndefined();
  });
});
