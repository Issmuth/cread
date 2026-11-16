import { createGate, type RarityGate } from './rarityGate';
import {
    bookEffect,
    cubicBezier,
    dealEffect,
    drawerEffect,
    hatchlingCount,
    planHatchlings,
    planPuffs,
    puffPose,
    scurryPose,
} from './spookyEffects';

/** A gate whose draws come from `draws` in turn, at time `t()`. */
function gateOf(draws: number[], t = () => 0): RarityGate {
  let i = 0;
  return createGate({ rng: () => draws[i++ % draws.length], now: t });
}

const BOX = { x: 100, y: 200, width: 40, height: 140 };

describe('what a touch sets off (67.11, 67.12, 67.13)', () => {
  test('a drawer pours 3 to 5 hatchlings on a "spiders" draw under 0.3, then goes quiet 30 to 75 s', () => {
    let now = 0;
    const gate = gateOf([0.29, 0.5], () => now);
    expect(drawerEffect(gate, () => 0.99)).toEqual({ kind: 'hatchlings', count: 5 });
    expect(gate.quietUntil('spiders')).toBe(30000 + 0.5 * 45000);
    now = 52000;
    expect(drawerEffect(gate, () => 0)).toBeNull();
    now = 52501;
    expect(drawerEffect(gate, () => 0)).toEqual({ kind: 'hatchlings', count: 3 });
    expect(drawerEffect(gateOf([0.31]), () => 0)).toBeNull();
  });

  test('a book raises dust first (p 0.3), and only without dust asks for two hatchlings (p 0.06)', () => {
    expect(bookEffect(gateOf([0.1, 0.5]))).toEqual({ kind: 'dust' });
    expect(bookEffect(gateOf([0.5, 0.05, 0.5]))).toEqual({ kind: 'hatchlings', count: 2 });
    expect(bookEffect(gateOf([0.5, 0.07]))).toBeNull();
  });

  test('the first deal of the shelf raises nothing; later ones raise dust with p 0.5', () => {
    expect(dealEffect(gateOf([0]), 1)).toBeNull();
    expect(dealEffect(gateOf([0.49, 0]), 2)).toEqual({ kind: 'dust' });
    expect(dealEffect(gateOf([0.5]), 2)).toBeNull();
  });
});

describe('hatchlings and puffs on a phone (67.11, 67.14)', () => {
  test("pour the Prototype's count times 0.6, rounded up", () => {
    expect([2, 3, 4, 5].map(hatchlingCount)).toEqual([2, 2, 3, 3]);
  });

  test('each hatchling scurries 50 to 160 pt, downward, from the lower part of the box', () => {
    let seed = 0.123;
    const random = () => (seed = (seed * 9301 + 0.49297) % 1);
    for (let k = 0; k < 50; k++) {
      for (const h of planHatchlings(BOX, 5, random)) {
        expect(h.left).toBeGreaterThanOrEqual(100 + 0.2 * 40 - 0.05);
        expect(h.left).toBeLessThanOrEqual(100 + 0.8 * 40 + 0.05);
        expect(h.top).toBeGreaterThanOrEqual(200 + 0.55 * 140 - 0.05);
        expect(h.top).toBeLessThanOrEqual(200 + 0.95 * 140 + 0.05);
        expect(h.dy).toBeGreaterThanOrEqual(14);
        expect(Math.hypot(h.dx, (h.dy - 14) / 0.9)).toBeLessThanOrEqual(160.2);
        expect(h.seconds).toBeGreaterThanOrEqual(0.9);
        expect(h.seconds).toBeLessThanOrEqual(1.8);
        expect(h.delay).toBeLessThanOrEqual(0.25);
      }
      expect(planHatchlings(BOX, 5, random)).toHaveLength(3);
    }
  });

  test('three puffs rise from the top 6 pt and fade over 1.1 to 1.9 s', () => {
    const puffs = planPuffs(BOX, () => 0.5);
    expect(puffs).toHaveLength(3);
    expect(puffs[0]).toEqual({ left: 120, top: 203, dx: 0, dy: -18, seconds: 1.5 });
    for (const p of planPuffs(BOX, () => 0.999)) {
      expect(p.dy).toBeCloseTo(-28, 0);
      expect(p.seconds).toBeCloseTo(1.9, 1);
    }
  });
});

describe('poses (67.14)', () => {
  test('the CSS cubic-bezier timing function', () => {
    expect(cubicBezier(0, 0, 1, 1, 0.3)).toBeCloseTo(0.3, 5);
    expect(cubicBezier(0.25, 0.6, 0.4, 1, 0)).toBe(0);
    expect(cubicBezier(0.25, 0.6, 0.4, 1, 1)).toBe(1);
    expect(cubicBezier(0.25, 0.6, 0.4, 1, 0.5)).toBeGreaterThan(0.5);
  });

  test('a hatchling runs through the scurry keyframes', () => {
    expect(scurryPose(-1, 100, 50)).toEqual({ x: 0, y: 0, scale: 1, opacity: 1 });
    expect(scurryPose(0, 100, 50)).toEqual({ x: 0, y: 0, scale: 1, opacity: 0 });
    const at40 = scurryPose(0.4, 100, 50);
    expect(at40.x).toBeCloseTo(45, 6);
    expect(at40.y).toBeCloseTo(20, 6);
    expect(at40.opacity).toBe(1);
    const at55 = scurryPose(0.55, 100, 50);
    expect(at55.x).toBeCloseTo(50, 6);
    expect(at55.y).toBeCloseTo(23, 6);
    expect(scurryPose(1, 100, 50)).toEqual({ x: 100, y: 50, scale: 1, opacity: 0 });
  });

  test('a puff grows from 0.6 to 2.4 while it fades from 0.7', () => {
    expect(puffPose(0, 10, 20)).toEqual({ x: 0, y: 0, scale: 0.6, opacity: 0.7 });
    const end = puffPose(1, 10, -20);
    expect(end.x).toBe(10);
    expect(end.y).toBe(-20);
    expect(end.scale).toBeCloseTo(2.4, 9);
    expect(end.opacity).toBe(0);
  });
});
