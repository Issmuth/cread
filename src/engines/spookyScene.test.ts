import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { rng } from './rng';
import { cornerWeb } from './spookyArt';
import {
  dustShift,
  dustStep,
  drapeSway,
  fogShift,
  glintOpacity,
  gutterLightOpacity,
  webSway,
  webTremble,
} from './spookyMotion';
import {
  isQuietScreen,
  rngAfterWebs,
  sceneWebs,
  SPOOKY_SCREENS,
  spookyScene,
  spookyScreenNumber,
  spookySeed,
  touchReachesWeb,
} from './spookyScene';

const DESIGN = path.resolve(__dirname, '../../../design');
const withPrototype = existsSync(path.join(DESIGN, 'index.html')) ? it : it.skip;

describe('spookyScene (66.3, 66.4)', () => {
  withPrototype('numbers the screens in the order of the Prototype .shot sections', () => {
    const html = readFileSync(path.join(DESIGN, 'index.html'), 'utf8');
    const ids = [...html.matchAll(/<section class="shot" id="([^"]+)"/g)].map((m) => m[1]);
    expect(SPOOKY_SCREENS).toEqual(ids);
  });

  it('seeds screen n with 4201 + 97 × (n − 1)', () => {
    expect(spookyScreenNumber('welcome')).toBe(1);
    expect(spookyScreenNumber('reader')).toBe(19);
    expect(spookyScreenNumber('account')).toBe(52);
    expect(spookySeed(1)).toBe(4201);
    expect(spookyScene('reader', 393).seed).toBe(4201 + 97 * 18);
  });

  it('draws in the Prototype order: the corner, the size, then the web', () => {
    // rng(4201) starts 0.2492..., 0.6998...: a left web 96 + 0.6998 × 66 pt across.
    const scene = spookyScene('welcome', 393);
    expect(scene.main.left).toBe(true);
    expect(scene.main.size).toBeCloseTo(96 + 0.6998602580279112 * 66, 12);
    const R = rng(4201);
    R();
    R();
    expect(scene.main).toEqual(cornerWeb(R, 96 + 0.6998602580279112 * 66, true));
  });

  it('hands the spiders the generator where the webs stopped', () => {
    for (const screen of SPOOKY_SCREENS) {
      const scene = spookyScene(screen, 393);
      const R = rng(scene.seed);
      for (let i = 0; i < scene.draws; i++) R();
      const next = rngAfterWebs(scene);
      expect([next(), next()]).toEqual([R(), R()]);
    }
  });

  it('gives every screen a corner web of the right size, the extras only off the reading pages', () => {
    let seconds = 0;
    let drapes = 0;
    for (const screen of SPOOKY_SCREENS) {
      const scene = spookyScene(screen, 393);
      expect(scene).toEqual(spookyScene(screen, 393));
      const [lo, hi] = isQuietScreen(screen) ? [80, 106] : [96, 162];
      expect(scene.main.size).toBeGreaterThanOrEqual(lo);
      expect(scene.main.size).toBeLessThan(hi);
      if (scene.second !== null) {
        seconds++;
        expect(scene.second.left).toBe(!scene.main.left);
        expect(scene.second.size).toBeGreaterThanOrEqual(56);
        expect(scene.second.size).toBeLessThan(92);
      }
      if (scene.drape !== null) {
        drapes++;
        expect(scene.drape.width).toBe(393);
      }
      if (isQuietScreen(screen)) expect([scene.second, scene.drape]).toEqual([null, null]);
    }
    expect(seconds).toBeGreaterThan(0);
    expect(drapes).toBeGreaterThan(0);
  });

  it('shakes a web for a touch within 42 % of its width of its centre', () => {
    const scene = spookyScene('welcome', 393);
    const web = sceneWebs(scene)[0];
    const S = web.size;
    // a left web: centre (S/2, S/2)
    expect(touchReachesWeb(web, 393, S / 2, S / 2)).toBe(true);
    expect(touchReachesWeb(web, 393, S / 2 + 0.41 * S, S / 2)).toBe(true);
    expect(touchReachesWeb(web, 393, S / 2 + 0.43 * S, S / 2)).toBe(false);
    expect(touchReachesWeb({ ...web, left: false }, 393, 393 - S / 2, S / 2)).toBe(true);
  });
});

describe('spookyMotion (66.5, 66.7)', () => {
  it('gutters the corner light through the gutterlight keyframes', () => {
    expect(gutterLightOpacity(0)).toBe(0.8);
    expect(gutterLightOpacity(0.1)).toBeCloseTo(0.68, 12);
    expect(gutterLightOpacity(0.12)).toBeCloseTo(0.76, 12);
    expect(gutterLightOpacity(0.52)).toBeCloseTo(0.86, 12);
    expect(gutterLightOpacity(1)).toBe(0.8);
  });

  it('slides the fog one 900 pt tile per cycle', () => {
    expect(fogShift(0)).toBe(0);
    expect(fogShift(0.5)).toBe(450);
  });

  it('drifts the dust in 640 steps, one tile a cycle', () => {
    expect(dustStep(0)).toBe(0);
    expect(dustStep(1 / 640 - 1e-9)).toBe(0);
    expect(dustStep(0.5)).toBe(320);
    expect(dustStep(1)).toBe(639);
    expect(dustShift(20, 193, 320)).toBeCloseTo(86.5, 12);
  });

  it('sways webs and drapes between their keyframes and trembles through rotate then skew', () => {
    expect(webSway(0)).toEqual({ skewX: -0.5, rotate: -0.25, rotateFirst: false });
    expect(webSway(1).skewX).toBeCloseTo(0.6, 12);
    expect(webSway(1).rotate).toBeCloseTo(0.3, 12);
    expect(drapeSway(0).skewX).toBe(-1.2);
    expect(drapeSway(1).skewX).toBeCloseTo(1.4, 12);
    expect(webTremble(0.15)).toEqual({ skewX: 1, rotate: 0.9, rotateFirst: true });
    expect(webTremble(0.45)).toEqual({ skewX: 0, rotate: 0.6, rotateFirst: true });
    expect(webTremble(1)).toEqual({ skewX: 0, rotate: 0, rotateFirst: true });
  });

  it('glints dew in five steps from 0.25', () => {
    expect([0, 0.2, 0.4, 0.6, 0.8, 0.99].map(glintOpacity).map((v) => Math.round(v * 100) / 100)).toEqual([
      0.25, 0.39, 0.53, 0.67, 0.81, 0.81,
    ]);
  });
});
