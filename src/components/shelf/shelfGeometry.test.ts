import { dayTokens, spookyTokens } from '@/theme/tokens';

import { gradientLine, placeLayer, premultipliedStops, resolveStops } from './cssLayers';
import { gradientImage } from './CssLayerSvg';
import { preScaleAngle } from './Drawer';
import { planLayers } from './layerPlan';
import { bookmarkPercent, nicheShades, nicheSnapOffsets, scrollRowEnds } from './nicheGeometry';
import { labelBox, labelLook, ornamentLayers, spineCorners } from './spineLook';

describe('placeLayer (background-position / background-size)', () => {
  test('resolves the band, hub and Ornament placements of the bindings', () => {
    expect(placeLayer({ position: '0 9px', size: '100% 3px' }, 30, 140)).toEqual({ x: 0, y: 9, w: 30, h: 3 });
    expect(placeLayer({ position: '0 calc(100% - 12px)', size: '100% 3px' }, 30, 140)).toEqual({ x: 0, y: 125, w: 30, h: 3 });
    expect(placeLayer({ position: 'left 0 bottom 26px', size: '100% 6px' }, 30, 140)).toEqual({ x: 0, y: 108, w: 30, h: 6 });
    expect(placeLayer({ position: '50% 16.5px', size: '8px 8px' }, 30, 140)).toEqual({ x: 11, y: 16.5, w: 8, h: 8 });
    expect(placeLayer({ position: 'left 50% bottom 19.5px', size: '8px 8px' }, 34, 136)).toEqual({ x: 13, y: 108.5, w: 8, h: 8 });
    expect(placeLayer({ position: '0 9.5px', size: '100% .7px' }, 28, 132)).toEqual({ x: 0, y: 9.5, w: 28, h: 0.7 });
  });

  test('a layer without position or size fills the box', () => {
    expect(placeLayer({}, 30, 140)).toEqual({ x: 0, y: 0, w: 30, h: 140 });
  });
});

describe('gradient stops', () => {
  test('a gradient line runs top to bottom at 180° and left to right at 90°', () => {
    const down = gradientLine(180, 30, 140);
    const round = (v: number): number => Math.round(v * 1e6) / 1e6 + 0;
    expect([down.x1, down.y1, down.x2, down.y2, down.length].map(round)).toEqual([15, 0, 15, 140, 140]);
    const across = gradientLine(90, 30, 140);
    expect([across.x1, across.y1, across.x2, across.y2, across.length].map(round)).toEqual([0, 70, 30, 70, 30]);
  });

  test('fixes up missing, px and calc() positions as CSS does', () => {
    const stops = resolveStops(
      [
        { colour: 'transparent', positions: ['calc(100% - 14px)'] },
        { colour: 'rgba(0,0,0,0.55)', positions: [] },
      ],
      170,
    );
    expect(stops).toEqual([
      { colour: 'transparent', at: 156 },
      { colour: 'rgba(0,0,0,0.55)', at: 170 },
    ]);
    expect(resolveStops([{ colour: '#000', positions: [] }, { colour: '#111', positions: [] }, { colour: '#222', positions: [] }], 10).map((s) => s.at)).toEqual([0, 5, 10]);
    expect(resolveStops([{ colour: '#000', positions: ['50%'] }, { colour: '#111', positions: ['20%'] }], 10).map((s) => s.at)).toEqual([5, 5]);
  });

  test('a transparent end takes the colour of the other end (premultiplied blending)', () => {
    const svg = premultipliedStops([{ colour: 'rgba(0,0,0,0.5)', at: 0 }, { colour: 'transparent', at: 8 }], 140);
    expect(svg).toEqual([
      { offset: 0, colour: 'rgb(0,0,0)', opacity: 0.5 },
      { offset: 8 / 140, colour: 'rgb(0,0,0)', opacity: 0 },
    ]);
  });
});

describe('planLayers', () => {
  test('the gilt weave and the lattice are rotated patterns of hard bands', () => {
    const gilt = planLayers(dayTokens.gradient.spineBGiltDeco, 28, 132);
    const weave = gilt.filter((p) => p.kind === 'pattern');
    expect(weave.map((p) => (p.kind === 'pattern' ? [p.rotate, p.period, p.bands.length] : null))).toEqual([
      [0, 2, 1],
      [90, 2, 1],
    ]);
    const lat = planLayers(dayTokens.gradient.spineBLatDeco, 34, 130, { 'rgba(217,180,106,0.8)': '#be786a' });
    const stripes = lat.filter((p) => p.kind === 'pattern');
    expect(stripes).toHaveLength(4);
    expect(stripes.every((p) => p.kind === 'pattern' && p.bands[0].colour === 'rgb(190,120,106)')).toBe(true);
    // `var(--sp-lat) 0 8px/100% 16px` places only the second of the two gradients; the first covers the Spine.
    expect(stripes.map((p) => p.rect.h)).toEqual([8, 130, 16, 130]);
  });

  test('a rule in one colour is a plain fill in the tinted foil', () => {
    const cloth = planLayers(dayTokens.gradient.spineDeco, 30, 138, { '#d9b46a': '#b4b194' });
    expect(cloth.filter((p) => p.kind === 'fill').map((p) => [p.rect.y, p.rect.h])).toEqual([
      [121, 1],
      [15, 1],
    ]);
  });
});

describe('gradientImage (a gradient layer drawn as a view)', () => {
  test('the line and stops of the plan become a CSS linear-gradient on the layer box', () => {
    const line = gradientLine(90, 30, 10);
    const image = gradientImage({
      kind: 'gradient',
      rect: { x: 0, y: 0, w: 30, h: 10 },
      x1: line.x1,
      y1: line.y1,
      x2: line.x2,
      y2: line.y2,
      stops: [
        { offset: 0, colour: 'rgb(0,0,0)', opacity: 0.5 },
        { offset: 0.25, colour: 'rgb(255,255,255)', opacity: 1 },
      ],
    });
    expect(image).toBe('linear-gradient(90deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,1) 25%)');
  });

  test('a line running down a placed layer is 180deg', () => {
    const line = gradientLine(180, 30, 10);
    const stops = [
      { offset: 0, colour: 'rgb(10,20,30)', opacity: 0 },
      { offset: 1, colour: 'rgb(10,20,30)', opacity: 0.2 },
    ];
    const at = { x1: line.x1 + 5, y1: line.y1 + 5, x2: line.x2 + 5, y2: line.y2 + 5 };
    expect(gradientImage({ kind: 'gradient', rect: { x: 5, y: 5, w: 30, h: 10 }, ...at, stops })).toBe(
      'linear-gradient(180deg, rgba(10,20,30,0) 0%, rgba(10,20,30,0.2) 100%)',
    );
  });
});

describe('Niche geometry (13.2, 13.9)', () => {
  test('a scrolling row starts and ends at the rim, as the Prototype lays it out', () => {
    expect(scrollRowEnds(dayTokens.size)).toEqual({ start: 0, end: 0 });
  });

  test('snap offsets put an object 14 pt inside the rim, clamped to the range, with both ends', () => {
    expect(nicheSnapOffsets([0, 37, 68, 101], 383, 341, 14)).toEqual([0, 23, 42]);
    expect(nicheSnapOffsets([0, 40], 300, 341, 14)).toEqual([0]);
  });

  test('a shade shows while more than 12 pt hides beyond its end', () => {
    expect(nicheShades(0, 383, 341)).toEqual({ less: false, more: true });
    expect(nicheShades(30, 383, 341)).toEqual({ less: true, more: false });
    expect(nicheShades(12, 383, 341)).toEqual({ less: false, more: true });
    expect(nicheShades(0, 300, 341)).toEqual({ less: false, more: false });
  });

  test('bookmark percent of the Seed_Data books', () => {
    expect(bookmarkPercent(112, 430)).toBe(26);
    expect(bookmarkPercent(160, 295)).toBe(54);
    expect(bookmarkPercent(14, 476)).toBe(3);
  });
});

describe('Spine look (14.3, 14.5)', () => {
  test('Ornaments sit where each Binding stamps them', () => {
    const tops = (key: 'spineBHubsDeco' | 'spineBGiltDeco' | 'spineBTwinDeco', w: number, h: number) =>
      ornamentLayers(dayTokens.gradient[key]).map((l) => placeLayer(l, w, h).y);
    expect(tops('spineBHubsDeco', 36, 136)).toEqual([16.5, 136 - 17.5 - 8]);
    expect(tops('spineBGiltDeco', 28, 132)).toEqual([14]);
    expect(tops('spineBTwinDeco', 34, 136)).toEqual([136 - 19.5 - 8]);
    expect(ornamentLayers(dayTokens.gradient.spineDeco)).toHaveLength(0);
    expect(ornamentLayers(dayTokens.gradient.spineBCalfDeco)).toHaveLength(0);
  });

  test('the label is centred, sized to the title and capped by the Binding', () => {
    const cloth = labelBox(labelLook(dayTokens), dayTokens, undefined, 30, 138, 60, 9.5);
    expect(cloth).toEqual({ left: (30 - 16.15) / 2, top: 34, thickness: 16.15, length: 70, pad: 5 });
    const long = labelBox(labelLook(dayTokens), dayTokens, undefined, 30, 138, 400, 7.5);
    expect(long.length).toBe(98);
    expect(long.thickness).toBeCloseTo(12.75);
    const twin = labelBox(labelLook(dayTokens, 'twin'), dayTokens, 'twin', 34, 136, 40, 9.5);
    expect(twin).toMatchObject({ left: 0, top: 19, thickness: 34, length: 52, pad: 6 });
    const calf = labelBox(labelLook(dayTokens, 'calf'), dayTokens, 'calf', 34, 140, 60, 9.5);
    expect(calf.top).toBe((140 - 3 - 70) / 2);
  });

  test('hubs and calf take their own corners', () => {
    expect(spineCorners(dayTokens.size, 'hubs')).toEqual({ tl: 6, tr: 6, br: 1, bl: 1 });
    expect(spineCorners(dayTokens.size, 'pb')).toEqual({ tl: 1.5, tr: 1.5, br: 1, bl: 1 });
    expect(spineCorners(spookyTokens.size)).toEqual({ tl: 5, tr: 5, br: 1, bl: 1 });
  });
});

test('preScaleAngle keeps an angle that does not lean sideways', () => {
  expect(preScaleAngle(180, 23 / 15)).toBeCloseTo(180);
  expect(preScaleAngle(90, 23 / 15)).toBeCloseTo(90);
});
