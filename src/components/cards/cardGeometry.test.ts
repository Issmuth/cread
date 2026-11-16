import { readdirSync } from 'node:fs';
import path from 'node:path';

import { dayTokens } from '@/theme/tokens';
import type { RadialLayer } from '@/theme/types';

import { conicSectorPath, cornerRadii, gradientStops, radialGeometry, roundRectPath, ruledLineTops } from './cssShapes';
import { CALM_FLAME, cubicBezier, flickPose } from './flick';
import { SEAL_EMBLEMS, SEAL_IMAGE_COUNT, SEAL_IMAGES } from './generated/sealImages';
import { ruledInk } from './Ruled';
import { isSealEmblem, sealImageKey, sealVariantIndex } from './sealImage';
import { thumpFrame } from './useStampThump';

describe('seal image keys (8.6, 11.4)', () => {
  test('variant is position mod 4, also for negative positions', () => {
    expect([0, 1, 2, 3, 4, 5, 11, -1].map(sealVariantIndex)).toEqual([0, 1, 2, 3, 0, 1, 3, 3]);
  });

  test('keys name emblem, tone, variant and size as the baked files do', () => {
    expect(sealImageKey('bell', 'red', 0, 'md')).toBe('bell-red-0');
    expect(sealImageKey('fire-simple', 'gold', 6, 'sm')).toBe('fire-simple-gold-2-sm');
    expect(sealImageKey('skull', 'moss', 7, 'md')).toBe('skull-moss-3');
  });

  test('every key of the index has its @2x and @3x files, and every file has a key', () => {
    const dir = path.resolve(__dirname, '../../../assets/seals');
    const files = readdirSync(dir).filter((f) => f.endsWith('.png'));
    const fromFiles = new Set(files.map((f) => f.replace(/@[23]x\.png$/, '')));
    const keys = Object.keys(SEAL_IMAGES);
    expect(SEAL_IMAGE_COUNT).toBe(24 * 3 * 4 * 2);
    expect(new Set(keys)).toEqual(fromFiles);
    for (const key of keys) {
      expect(files).toContain(`${key}@2x.png`);
      expect(files).toContain(`${key}@3x.png`);
    }
  });

  test('only the 24 Seals_Screen emblems are seal emblems', () => {
    expect(SEAL_EMBLEMS).toHaveLength(24);
    expect(isSealEmblem('ghost')).toBe(true);
    expect(isSealEmblem('eye-slash')).toBe(false);
  });
});

describe('CSS shapes', () => {
  test('the seal outline scales every radius by 100/102, as the CSS overlap rule does', () => {
    const c = cornerRadii(60, 60, [47, 53, 50, 50], [52, 48, 54, 46]);
    const f = 100 / 102;
    expect(c.tl.x).toBeCloseTo(28.2 * f);
    expect(c.tr.y).toBeCloseTo(28.8 * f);
    expect(c.br.y).toBeCloseTo(32.4 * f);
    expect(c.tr.y + c.br.y).toBeCloseTo(60);
  });

  test('the flame has 9 × 19.84 pt top corners and 9 × 12.16 pt bottom corners', () => {
    const c = cornerRadii(18, 32, [50, 50, 50, 50], [62, 62, 38, 38]);
    expect(c.tl).toEqual({ x: 9, y: expect.closeTo(19.84) });
    expect(c.bl).toEqual({ x: 9, y: expect.closeTo(12.16) });
    expect(roundRectPath(18, 32, c)).toBe(
      'M9 0 H9 A9 19.84 0 0 1 18 19.84 V19.84 A9 12.16 0 0 1 9 32 H9 A9 12.16 0 0 1 0 19.84 V19.84 A9 19.84 0 0 1 9 0 Z',
    );
  });

  test('an ellipse gradient at farthest-corner keeps the farthest-side ratio through the corner', () => {
    const layer = dayTokens.gradient.candleFlame[0] as RadialLayer;
    const g = radialGeometry(layer, 18, 32);
    expect(g.cx).toBe(9);
    expect(g.cy).toBeCloseTo(24.96);
    expect(g.rx).toBeCloseTo(9 * Math.SQRT2);
    expect(g.ry).toBeCloseTo(24.96 * Math.SQRT2);
    expect(g.stops.map((s) => s.offset)).toEqual([0, 0.18, 0.42, 0.78]);
  });

  test('stops without positions spread out; transparent takes its neighbour at zero opacity', () => {
    const stops = gradientStops(
      [
        { colour: '#111111', positions: [] },
        { colour: '#222222', positions: [] },
        { colour: 'transparent', positions: ['80%'] },
      ],
      10,
    );
    expect(stops).toEqual([
      { offset: 0, colour: '#111111', opacity: 1 },
      { offset: 0.4, colour: '#222222', opacity: 1 },
      { offset: 0.8, colour: '#222222', opacity: 0 },
    ]);
  });

  test('the ring sector starts at 12 o\'clock and goes clockwise', () => {
    expect(conicSectorPath(26, 26, 26, 0)).toBeNull();
    expect(conicSectorPath(26, 26, 26, 25)).toBe('M26 26 L26 0 A26 26 0 0 1 52 26 Z');
    expect(conicSectorPath(26, 26, 26, 75)).toBe('M26 26 L26 0 A26 26 0 1 1 0 26 Z');
    expect(conicSectorPath(26, 26, 26, 140)).toContain('A26 26 0 1 1 26 52');
  });

  test('ruled lines sit along the bottom of every 28 pt row', () => {
    expect(ruledInk(dayTokens.gradient.ruled)).toEqual({ colour: 'rgba(60,90,130,0.28)', row: 28 });
    expect(ruledLineTops(84, 28)).toEqual([27, 55, 83]);
    expect(ruledLineTops(27, 28)).toEqual([]);
  });
});

describe('flame flick (12.5, 12.6)', () => {
  test('passes through each keyframe at its quarter', () => {
    expect(flickPose(0)).toEqual({ scaleX: 1, scaleY: 1, rotate: -1 });
    expect(flickPose(0.25)).toEqual({ scaleX: 1.05, scaleY: 0.95, rotate: 2 });
    expect(flickPose(0.5).rotate).toBeCloseTo(-2);
    expect(flickPose(0.75).scaleY).toBeCloseTo(0.98);
    expect(flickPose(1)).toEqual(flickPose(0));
  });

  test('eases each interval in and out', () => {
    expect(cubicBezier(0.42, 0, 0.58, 1, 0.5)).toBeCloseTo(0.5);
    expect(cubicBezier(0.42, 0, 0.58, 1, 0.1)).toBeLessThan(0.1);
    expect(flickPose(0.125).rotate).toBeCloseTo(0.5, 1);
  });

  test('the calm flame is upright at scale 1', () => {
    expect(CALM_FLAME).toEqual({ scaleX: 1, scaleY: 1, rotate: 0 });
  });
});

describe('stamp thump frame (11.6)', () => {
  test('runs from scale 2.6 and opacity 0 to scale 1 and opacity 0.88, clamping overshoot', () => {
    expect(thumpFrame(0)).toEqual({ scale: 2.6, opacity: 0 });
    expect(thumpFrame(1)).toEqual({ scale: 1, opacity: 0.88 });
    expect(thumpFrame(1.3).opacity).toBe(1);
  });
});
