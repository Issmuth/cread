import { useUiStore } from '@/state/ui';

import { cropToCover240x360, cropToSquare192, toPixelRect } from './crops';
import { deleteKeptPhoto, saveKeptPhoto } from './keptPhoto';

/** What the manipulator and the file system were asked to do. */
const mockLog: {
  loads: { source: string; options?: object }[];
  crops: object[];
  resizes: object[];
  saves: object[];
  moves: { from: string; to: string }[];
  deleted: string[];
  existing: Set<string>;
} = { loads: [], crops: [], resizes: [], saves: [], moves: [], deleted: [], existing: new Set() };

/** Pixel size of the picture the mock "decodes". */
let mockPictureSize = { width: 3000, height: 4000 };

type MockRef = {
  width: number;
  height: number;
  release: () => void;
  saveAsync: (o: object) => Promise<object>;
};

jest.mock('expo-image-manipulator', () => {
  let saved = 0;
  const makeRef = (width: number, height: number): MockRef => ({
    width,
    height,
    release: () => {},
    saveAsync: async (options: object) => {
      mockLog.saves.push(options);
      saved += 1;
      const uri = `file:///cache/manip-${saved}.jpg`;
      mockLog.existing.add(uri);
      return { uri, width, height };
    },
  });
  return {
    __esModule: true,
    SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
    ImageManipulator: {
      manipulate: (source: string | MockRef, options?: object) => {
        let size =
          typeof source === 'string'
            ? (mockLog.loads.push({ source, options }), { ...mockPictureSize })
            : { width: source.width, height: source.height };
        const context = {
          crop: (rect: { width: number; height: number }) => {
            mockLog.crops.push(rect);
            size = { width: rect.width, height: rect.height };
            return context;
          },
          resize: (next: { width: number; height: number }) => {
            mockLog.resizes.push(next);
            size = { ...next };
            return context;
          },
          renderAsync: async () => makeRef(size.width, size.height),
          release: () => {},
        };
        return context;
      },
    },
  };
});

jest.mock('expo-file-system', () => {
  class Directory {
    uri: string;
    constructor(...parts: (string | Directory)[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    create() {}
  }
  class File {
    uri: string;
    constructor(...parts: (string | Directory)[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    get exists() {
      return mockLog.existing.has(this.uri);
    }
    async move(target: File) {
      mockLog.moves.push({ from: this.uri, to: target.uri });
      mockLog.existing.delete(this.uri);
      mockLog.existing.add(target.uri);
      this.uri = target.uri;
    }
    delete() {
      mockLog.deleted.push(this.uri);
      mockLog.existing.delete(this.uri);
    }
  }
  return { __esModule: true, File, Directory, Paths: { document: new Directory('file:///docs') } };
});

beforeEach(() => {
  mockLog.loads = [];
  mockLog.crops = [];
  mockLog.resizes = [];
  mockLog.saves = [];
  mockLog.moves = [];
  mockLog.deleted = [];
  mockLog.existing = new Set();
  mockPictureSize = { width: 3000, height: 4000 };
  useUiStore.getState().reset();
});

describe('toPixelRect', () => {
  it('rounds to whole pixels and stays inside the image', () => {
    expect(toPixelRect({ x: 0.4, y: 299.6, width: 1000.5, height: 1000.5 }, 1000, 1300)).toEqual({
      originX: 0,
      originY: 300,
      width: 1000,
      height: 1000,
    });
  });
});

describe('cropToSquare192', () => {
  it('cuts the face square 0.3 down a tall picture and scales it to a 192 px JPEG at 0.86', async () => {
    const result = await cropToSquare192('file:///DCIM/me.jpg');
    expect(result).toEqual({ kind: 'ok', uri: 'file:///cache/manip-1.jpg' });
    expect(mockLog.loads[0]).toEqual({
      source: 'file:///DCIM/me.jpg',
      options: { maxWidth: 2048, maxHeight: 2048 },
    });
    // The mock decodes at 3000 × 4000: s = 3000, top = 0.3 × 1000.
    expect(mockLog.crops).toEqual([{ originX: 0, originY: 300, width: 3000, height: 3000 }]);
    expect(mockLog.resizes).toEqual([{ width: 192, height: 192 }]);
    expect(mockLog.saves).toEqual([{ format: 'jpeg', compress: 0.86, base64: false }]);
  });

  it('centres the square of a wide picture', async () => {
    mockPictureSize = { width: 4000, height: 3000 };
    await cropToSquare192('file:///DCIM/me.jpg');
    expect(mockLog.crops).toEqual([{ originX: 500, originY: 0, width: 3000, height: 3000 }]);
  });
});

describe('cropToCover240x360', () => {
  it('cuts 2 : 3 from the centre, scales to 240 × 360 and keeps it in the documents', async () => {
    const result = await cropToCover240x360('file:///DCIM/book.jpg');
    expect(mockLog.crops).toEqual([{ originX: 167, originY: 0, width: 2667, height: 4000 }]);
    expect(mockLog.resizes).toEqual([{ width: 240, height: 360 }]);
    expect(mockLog.saves).toEqual([{ format: 'jpeg', compress: 0.86, base64: false }]);
    expect(result).toEqual({ kind: 'ok', uri: expect.stringMatching(/^file:\/\/\/docs\/covers\/cover-\d+\.jpg$/) });
  });
});

describe('Kept_Photo', () => {
  it('saves a new Kept_Photo in place of the earlier one', async () => {
    mockLog.existing.add('file:///cache/a.jpg');
    const first = await saveKeptPhoto('file:///cache/a.jpg');
    if (first.kind !== 'ok') throw new Error('first save failed');
    expect(first.path).toMatch(/^file:\/\/\/docs\/kept-photo\/face-\d+\.jpg$/);
    expect(useUiStore.getState().keptPhotoPath).toBe(first.path);

    jest.setSystemTime(Date.now() + 1000);
    mockLog.existing.add('file:///cache/b.jpg');
    const second = await saveKeptPhoto('file:///cache/b.jpg');
    if (second.kind !== 'ok') throw new Error('second save failed');
    expect(second.path).not.toBe(first.path);
    expect(useUiStore.getState().keptPhotoPath).toBe(second.path);
    expect(mockLog.deleted).toEqual([first.path]);
  });

  it('deletes the Kept_Photo from the device when taken off', async () => {
    mockLog.existing.add('file:///cache/a.jpg');
    const saved = await saveKeptPhoto('file:///cache/a.jpg');
    if (saved.kind !== 'ok') throw new Error('save failed');
    deleteKeptPhoto();
    expect(useUiStore.getState().keptPhotoPath).toBeNull();
    expect(mockLog.deleted).toEqual([saved.path]);
    expect(() => deleteKeptPhoto()).not.toThrow();
  });
});
