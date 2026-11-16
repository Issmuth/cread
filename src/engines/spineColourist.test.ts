import { contrast, fromLab, parseHex, toHex, toLab } from './labColour';
import { SAMPLE_HEIGHT, SAMPLE_WIDTH, sampleWindow, type PixelSource, type RGBAImage } from './pixelSource';
import { colourise, colouriseUri } from './spineColourist';
import { deriveSpinePaint, fitTitleSize, titleLabelMax } from './spineText';

/** A 64 × 96 sample whose first `split` pixels are `a` and the rest `b`. */
function sample(a: number[], b: number[], split: number): RGBAImage {
  const n = SAMPLE_WIDTH * SAMPLE_HEIGHT;
  const data = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) data.set(i < split ? a : b, i * 4);
  return { width: SAMPLE_WIDTH, height: SAMPLE_HEIGHT, data };
}

describe('labColour', () => {
  it('writes clamped, rounded, lower-case hex', () => {
    expect(toHex([255.4, -3, 171.5])).toBe('#ff00ac');
    expect(parseHex('#ff00ac')).toEqual([255, 0, 172]);
  });

  it('gives 21:1 for black on white and round-trips Lab', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    const back = fromLab(toLab([79, 63, 49]));
    [79, 63, 49].forEach((v, i) => expect(back[i]).toBeCloseTo(v, 0));
  });
});

describe('colourise', () => {
  it('finds no colours when no pixel is opaque enough', () => {
    expect(colourise(sample([10, 20, 30, 127], [10, 20, 30, 0], 100))).toEqual({ kind: 'none' });
  });

  it('takes the largest group as cloth and a contrasting group as title', () => {
    const result = colourise(sample([239, 230, 210, 255], [40, 60, 120, 255], 1000));
    expect(result).toEqual({ kind: 'found', cloth: '#283c78', title: '#efe6d2' });
  });

  it('falls back to cream or ink and lifts contrast to at least 3.3', () => {
    const result = colourise(sample([128, 120, 110, 255], [128, 120, 110, 255], 0));
    if (result.kind !== 'found') throw new Error('expected colours');
    expect(contrast(parseHex(result.title), parseHex(result.cloth))).toBeGreaterThanOrEqual(3.3);
  });

  it('gives no colours for an image the source cannot decode', async () => {
    const source: PixelSource = { sample: async () => null };
    await expect(colouriseUri(source, 'file:///x.heic')).resolves.toEqual({ kind: 'none' });
  });

  it('windows 4%–96% across and 3%–97% down', () => {
    expect(sampleWindow(1000, 1000)).toEqual({ x: 40, y: 30, width: 920, height: 940 });
  });
});

describe('spineText', () => {
  it('lightens the label toward white under a darker title (tint)', () => {
    const paint = deriveSpinePaint('#c1955e', '#5a4222');
    expect(paint.label).toBe('#cfac81');
    expect(paint.shadow).toEqual({ colour: '#ffffff', opacity: 0.3, offsetY: 0.7 });
  });

  it('darkens the label under a lighter title (tint)', () => {
    const paint = deriveSpinePaint('#644632', '#eadcbf');
    expect(paint.label).toBe(toHex([100 * 0.72, 70 * 0.72, 50 * 0.72]));
    expect(paint.shadow).toEqual({ colour: '#000000', opacity: 0.55, offsetY: 1 });
  });

  it('shrinks by 0.5 pt from the binding start size and stops at 7.5 pt', () => {
    const measure = (size: number) => size * 10;
    expect(fitTitleSize(measure, 100)).toBe(9);
    expect(fitTitleSize(measure, 100, 'pb')).toBe(8.5);
    expect(fitTitleSize(measure, 20, 'hubs')).toBe(7.5);
    expect(titleLabelMax(146, 'hubs')).toBe(70);
  });
});
