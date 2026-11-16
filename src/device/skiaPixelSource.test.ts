import { Skia, type SkData } from '@shopify/react-native-skia';

import { SAMPLE_HEIGHT, SAMPLE_WIDTH } from '@/engines/pixelSource';
import { colouriseUri } from '@/engines/spineColourist';

import { createSkiaPixelSource, sampleEncoded } from './skiaPixelSource';

/**
 * A 200 × 300 PNG, encoded by Skia: a green frame 3 % deep (inside the 4 % / 3 % margins the
 * sample leaves out), then red on the left half and blue on the right.
 */
function framedPng(): Uint8Array {
  const w = 200;
  const h = 300;
  const surface = Skia.Surface.Make(w, h);
  if (surface === null) throw new Error('no surface');
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setColor(Skia.Color('#00ff00'));
  canvas.drawRect(Skia.XYWHRect(0, 0, w, h), paint);
  paint.setColor(Skia.Color('#ff0000'));
  canvas.drawRect(Skia.XYWHRect(w * 0.04, h * 0.03, w * 0.46, h * 0.94), paint);
  paint.setColor(Skia.Color('#0000ff'));
  canvas.drawRect(Skia.XYWHRect(w * 0.5, h * 0.03, w * 0.46, h * 0.94), paint);
  surface.flush();
  return surface.makeImageSnapshot().encodeToBytes();
}

function pixel(data: ArrayLike<number>, x: number, y: number): number[] {
  const i = (y * SAMPLE_WIDTH + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

describe('sampleEncoded', () => {
  it('returns the 64 × 96 sample of the 4%–96% by 3%–97% window', () => {
    const sample = sampleEncoded(Skia.Data.fromBytes(framedPng()));
    expect(sample).not.toBeNull();
    if (sample === null) return;
    expect(sample.width).toBe(SAMPLE_WIDTH);
    expect(sample.height).toBe(SAMPLE_HEIGHT);
    expect(sample.data.length).toBe(SAMPLE_WIDTH * SAMPLE_HEIGHT * 4);
    // The frame lies outside the window: no corner of the sample is green.
    for (const [x, y] of [
      [0, 0],
      [SAMPLE_WIDTH - 1, 0],
      [0, SAMPLE_HEIGHT - 1],
      [SAMPLE_WIDTH - 1, SAMPLE_HEIGHT - 1],
    ]) {
      expect(pixel(sample.data, x, y)[1]).toBe(0);
    }
    expect(pixel(sample.data, 2, 48)).toEqual([255, 0, 0, 255]);
    expect(pixel(sample.data, SAMPLE_WIDTH - 3, 48)).toEqual([0, 0, 255, 255]);
  });

  it('returns null for bytes Skia cannot decode', () => {
    expect(sampleEncoded(Skia.Data.fromBytes(new Uint8Array([1, 2, 3, 4, 5])))).toBeNull();
  });
});

describe('createSkiaPixelSource', () => {
  const png = framedPng();
  const files: Record<string, Uint8Array> = {
    'file:///picked.jpg': png,
    'file:///cache/small.png': png,
    'file:///picked.heic': new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]),
  };
  const load = async (uri: string): Promise<SkData> => {
    const bytes = files[uri];
    if (bytes === undefined) throw new Error(`missing ${uri}`);
    return Skia.Data.fromBytes(bytes);
  };

  it('samples the downscaled copy and removes it after reading', async () => {
    const dispose = jest.fn();
    const loads: string[] = [];
    const source = createSkiaPixelSource({
      downscale: async () => ({ uri: 'file:///cache/small.png', dispose }),
      load: (uri) => {
        loads.push(uri);
        return load(uri);
      },
    });
    const sample = await source.sample('file:///picked.jpg');
    expect(sample?.width).toBe(SAMPLE_WIDTH);
    expect(loads).toEqual(['file:///cache/small.png']);
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it('decodes the original with Skia when no downscaled copy can be made', async () => {
    const source = createSkiaPixelSource({
      downscale: async () => {
        throw new Error('no decoder');
      },
      load,
    });
    const sample = await source.sample('file:///picked.jpg');
    expect(sample === null ? null : pixel(sample.data, 2, 48)).toEqual([255, 0, 0, 255]);
  });

  it('gives the colourist its "no colours" result when nothing decodes', async () => {
    const source = createSkiaPixelSource({ downscale: async () => null, load });
    await expect(source.sample('file:///picked.heic')).resolves.toBeNull();
    await expect(source.sample('file:///missing.jpg')).resolves.toBeNull();
    await expect(colouriseUri(source, 'file:///picked.heic')).resolves.toEqual({ kind: 'none' });
  });

  it('colours a decodable picture', async () => {
    const source = createSkiaPixelSource({ downscale: async () => null, load });
    await expect(colouriseUri(source, 'file:///picked.jpg')).resolves.toMatchObject({
      kind: 'found',
    });
  });
});
