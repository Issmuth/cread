import {
    batFlights,
    f,
    flapWingPath,
    parseWing,
    pathXExtent,
    transitionKind,
} from './nightfall';

// `BAT` in design/spooky.js
const LEFT = 'M-4 -2C-12 -17 -27 -15 -37 -3C-32 -5 -29 -3 -27 2C-24 -2 -20 -1 -18 4C-15 0 -11 0 -9 5C-7 2 -5 2 -4 4Z';
const RIGHT = 'M4 -2C12 -17 27 -15 37 -3C32 -5 29 -3 27 2C24 -2 20 -1 18 4C15 0 11 0 9 5C7 2 5 2 4 4Z';

function sequence(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('batFlights (4.10)', () => {
  test('draws random() in the Prototype order and rounds through f()', () => {
    // s, y0, x0, y1, d, dl, opacity
    const [bat] = batFlights(1, 400, 800, sequence([0.9, 0.5, 0.25, 0.5, 0.5, 0.5, 0.2]));
    const s = 0.35 + 0.9 * 1.5; // 1.7: blurred
    const y0 = 800 * (0.25 + 0.5 * 0.85);
    expect(bat).toEqual({
      scale: f(s),
      y0: f(y0),
      x0: f(-120 - 0.25 * 300),
      x1: 560,
      y1: f(y0 - 800 * (0.3 + 0.5 * 0.6)),
      durationMs: Math.round(f(1.1 + 0.5 * 1.3) * 1000),
      delayMs: Math.round(f(0.5 * 0.7) * 1000),
      opacity: f(0.55 + 0.2 * 0.45),
      blur: 1.5,
    });
  });

  test('stays inside the Prototype ranges', () => {
    const W = 390;
    const H = 844;
    const flights = batFlights(500, W, H);
    expect(flights).toHaveLength(500);
    for (const b of flights) {
      expect(b.x0).toBeGreaterThanOrEqual(-420);
      expect(b.x0).toBeLessThanOrEqual(-120);
      expect(b.x1).toBe(W + 160);
      expect(b.y0).toBeGreaterThanOrEqual(f(H * 0.25));
      expect(b.y0).toBeLessThanOrEqual(f(H * 1.1));
      const rise = b.y0 - b.y1;
      expect(rise).toBeGreaterThanOrEqual(H * 0.3 - 0.2);
      expect(rise).toBeLessThanOrEqual(H * 0.9 + 0.2);
      expect(b.scale).toBeGreaterThanOrEqual(0.3);
      expect(b.scale).toBeLessThanOrEqual(1.9);
      expect(b.durationMs).toBeGreaterThanOrEqual(1100);
      expect(b.durationMs).toBeLessThanOrEqual(2400);
      expect(b.delayMs).toBeGreaterThanOrEqual(0);
      expect(b.delayMs).toBeLessThanOrEqual(700);
      expect(b.opacity).toBeGreaterThanOrEqual(0.5);
      expect(b.opacity).toBeLessThanOrEqual(1);
      expect([0, 1.5]).toContain(b.blur);
    }
  });

  test('a small bat is not blurred', () => {
    const [bat] = batFlights(1, 400, 800, () => 0);
    expect(bat.scale).toBe(f(0.35));
    expect(bat.blur).toBe(0);
  });
});

describe('transitionKind (4.4, 4.5)', () => {
  test('nightfall into the Spooky_Theme, dawn into the Day_Theme', () => {
    expect(transitionKind('spooky')).toBe('nightfall');
    expect(transitionKind('day')).toBe('dawn');
  });
});

describe('wing flap geometry', () => {
  test('the fill boxes span x -37..-4 and 4..37, so the origins are -4 and 4', () => {
    const left = parseWing(LEFT, 'left');
    expect(pathXExtent(left.commands, left.coords)).toEqual([-37, -4]);
    expect(left.originX).toBe(-4);
    expect(parseWing(RIGHT, 'right').originX).toBe(4);
  });

  test('cubic extrema count toward the extent', () => {
    // A bulge whose control points reach x = 10; the curve itself peaks at 7.5.
    expect(pathXExtent(['M', 'C'], [0, 0, 10, 0, 10, 10, 0, 10])).toEqual([0, 7.5]);
  });

  test('progress 0 is the drawn wing, progress 1 is scaleX(.3) skewY(-14deg) about the origin', () => {
    const left = parseWing(LEFT, 'left');
    expect(flapWingPath(left, 0)).toBe(
      'M-4 -2C-12 -17 -27 -15 -37 -3C-32 -5 -29 -3 -27 2C-24 -2 -20 -1 -18 4C-15 0 -11 0 -9 5C-7 2 -5 2 -4 4Z',
    );
    const k = Math.tan((-14 * Math.PI) / 180);
    const r = (v: number) => Math.round(v * 1000) / 1000;
    const tip = `${r(-4 + 0.3 * -33)} ${r(-3 + k * -33)}`;
    expect(flapWingPath(left, 1).startsWith(`M-4 -2C${r(-4 + 0.3 * -8)} ${r(-17 + k * -8)}`)).toBe(true);
    expect(flapWingPath(left, 1)).toContain(tip);
  });

  test('rejects commands the wings do not use', () => {
    expect(() => parseWing('M0 0l1 1', 'left')).toThrow('unsupported command');
  });
});
