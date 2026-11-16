import { rng } from './rng';
import {
    castSpiders,
    crawlerTurn,
    crawlPath,
    createCrawler,
    createDangler,
    createSitter,
    danglerCentre,
    legSwing,
    pointOnPath,
    screenWants,
    steppedLeg,
    WANTS,
    type CrawlerSpec,
    type DanglerSpec,
    type SitterSpec,
} from './spiders';
import { SPOOKY_SCREENS, spookyScene } from './spookyScene';

const W = 393;
const H = 852;

describe('WANTS placement (67.2)', () => {
  test.each([
    ['shelf', ['crawler', 'sitter']],
    ['welcome', ['crawler']],
    ['today', ['sitter']],
    ['library', ['dangler', 'crawler']],
    ['streak', ['dangler']],
    ['drawer', ['dangler']],
    ['checkpoint', ['crawler']],
    ['settings', ['sitter']],
    ['readalong', ['sitter']],
    ['reader', []],
    ['aids', []],
  ] as const)('%s keeps its set spiders whatever its roll', (screen, want) => {
    for (const roll of [0, 0.3, 0.5, 0.99]) expect(screenWants(screen, roll)).toEqual(want);
    expect(castSpiders(spookyScene(screen, W), H).brains.map((b) => b.behavior)).toEqual(want);
  });

  test('every other screen rolls a dangler (0.22), a crawler (0.24), a sitter (0.24) or none (0.30)', () => {
    expect(screenWants('quests', 0.21)).toEqual(['dangler']);
    expect(screenWants('quests', 0.22)).toEqual(['crawler']);
    expect(screenWants('quests', 0.45)).toEqual(['crawler']);
    expect(screenWants('quests', 0.46)).toEqual(['sitter']);
    expect(screenWants('quests', 0.69)).toEqual(['sitter']);
    expect(screenWants('quests', 0.7)).toEqual([]);
    const rolled = SPOOKY_SCREENS.filter((s) => WANTS[s] === undefined);
    for (const screen of rolled) expect(castSpiders(spookyScene(screen, W), H).brains.length).toBeLessThanOrEqual(1);
  });

  test('a screen deals the same spiders on every visit', () => {
    const a = castSpiders(spookyScene('library', W), H).brains.map((b) => b.spec);
    const b = castSpiders(spookyScene('library', W), H).brains.map((b) => b.spec);
    expect(a).toEqual(b);
  });

  test('set-down numbers fall in the Prototype ranges', () => {
    for (const screen of SPOOKY_SCREENS) {
      const scene = spookyScene(screen, W);
      for (const brain of castSpiders(scene, H).brains) {
        if (brain.behavior === 'dangler') {
          const { kind, x, max, drop } = brain.spec;
          expect(['widow', 'orb']).toContain(kind);
          expect(x).toBeGreaterThanOrEqual(130);
          expect(x).toBeLessThanOrEqual(W - 120);
          expect(max).toBeGreaterThanOrEqual(60);
          expect(max).toBeLessThanOrEqual(140);
          expect(drop).toBeGreaterThanOrEqual(24);
          expect(drop).toBeLessThanOrEqual(max);
        } else if (brain.behavior === 'crawler') {
          expect(['cellar', 'orb']).toContain(brain.spec.kind);
          expect(brain.spec.dist).toBeGreaterThanOrEqual(40000);
          expect(brain.spec.dist).toBeLessThan(42400);
        } else {
          const { kind, left, rotate, home } = brain.spec;
          expect(['orb', 'widow']).toContain(kind);
          expect(left).toBe(scene.main.left);
          expect(Math.abs(rotate)).toBeGreaterThanOrEqual(30);
          expect(Math.abs(rotate)).toBeLessThanOrEqual(50);
          expect(Math.sign(rotate)).toBe(left ? -1 : 1);
          expect(home).toEqual({ x: scene.main.size - scene.main.hx, y: scene.main.hy });
        }
      }
    }
  });
});

describe('dangler (67.3, 67.4)', () => {
  const spec: DanglerSpec = { behavior: 'dangler', kind: 'widow', x: 200, max: 120, drop: 50 };

  test('drops to 16 pt .. its maximum over 2.6 to 5.2 s, then waits 10 to 26 s', () => {
    const brain = createDangler(spec, rng(7));
    let now = 0;
    for (let i = 0; i < 200; i++) {
      const move = brain.tick(now);
      if (move !== null) {
        expect(move.to).toBeGreaterThanOrEqual(16);
        expect(move.to).toBeLessThanOrEqual(120);
        expect(move.seconds).toBeGreaterThanOrEqual(2.6);
        expect(move.seconds).toBeLessThanOrEqual(5.2);
        const wait = brain.state.next - now;
        expect(wait).toBeGreaterThanOrEqual(10000);
        expect(wait).toBeLessThanOrEqual(26000);
      }
      now += 350;
    }
  });

  test('a touch reels it up to 4 pt in 0.42 s and holds it for 2.8 s; a reeled-up spider stays', () => {
    const brain = createDangler(spec, rng(7));
    expect(brain.react(1000)).toEqual({ to: 4, seconds: 0.42, fast: true });
    expect(brain.tick(3700)).toBeNull();
    expect(brain.react(3700)).toBeNull();
    expect(brain.tick(3800)).not.toBeNull();
  });

  test('its centre hangs under the thread, 22 % of the box below the drop, and swings with it', () => {
    expect(danglerCentre(200, 50, 40, 0)).toEqual([200, 50 + 0.22 * 40]);
    const [x, y] = danglerCentre(200, 50, 40, 2.6);
    expect(Math.hypot(x - 200, y)).toBeCloseTo(58.8, 6);
    expect(x).toBeLessThan(200);
  });
});

describe('crawler (67.5, 67.6)', () => {
  const spec: CrawlerSpec = { behavior: 'crawler', kind: 'cellar', path: crawlPath(W, H), dist: 41000, dir: 1 };

  test('walks 28 to 148 pt at 24 to 46 pt/s, pausing 4 to 13.5 s after each walk', () => {
    const brain = createCrawler(spec, rng(11));
    let now = 0;
    let turns = 0;
    let dir = brain.state.dir;
    for (let i = 0; i < 2000; i++) {
      const before = brain.state.dist;
      const move = brain.tick(now);
      if (move !== null) {
        const step = Math.abs(move.to - before);
        expect(step).toBeGreaterThanOrEqual(28);
        expect(step).toBeLessThanOrEqual(148);
        const speed = step / move.seconds;
        expect(speed).toBeGreaterThanOrEqual(24);
        expect(speed).toBeLessThanOrEqual(46);
        const pause = brain.state.next - now - move.seconds * 1000;
        expect(pause).toBeGreaterThanOrEqual(4000);
        expect(pause).toBeLessThanOrEqual(13500);
        expect(move.reversed).toBe(brain.state.dir < 0);
        if (brain.state.dir !== dir) turns++;
        dir = brain.state.dir;
      }
      now += 350;
    }
    expect(turns).toBeGreaterThan(0);
  });

  test('a touch runs it 150 to 240 pt along its way in 0.5 s', () => {
    const brain = createCrawler(spec, rng(11));
    const move = brain.react(0);
    expect(move.seconds).toBe(0.5);
    expect(move.fast).toBe(true);
    expect(move.to - 41000).toBeGreaterThanOrEqual(150);
    expect(move.to - 41000).toBeLessThanOrEqual(240);
    expect(brain.state.next).toBe(1900);
  });
});

describe('the crawler path, 13 pt in with 30 pt corners', () => {
  const path = crawlPath(W, H);

  test('starts after the top left corner heading right and goes round clockwise', () => {
    expect(pointOnPath(path, 0)).toEqual({ x: 43, y: 13, angle: 0 });
    const right = pointOnPath(path, path.across + path.bend + 10);
    expect(right.x).toBeCloseTo(W - 13, 6);
    expect(right.y).toBeCloseTo(43 + 10, 6);
    expect(right.angle).toBeCloseTo(90, 6);
    const bottom = pointOnPath(path, path.across + path.down + 2 * path.bend + path.across / 2);
    expect(bottom.x).toBeCloseTo(W / 2, 6);
    expect(bottom.y).toBeCloseTo(H - 13, 6);
    expect(bottom.angle).toBeCloseTo(180, 6);
  });

  test('turns a quarter through each quadratic corner, its middle at (1 − ¼, ¼) of the corner', () => {
    expect(path.bend).toBeCloseTo(1.6232 * 30, 2);
    const mid = pointOnPath(path, path.across + path.bend / 2);
    expect(mid.angle).toBeCloseTo(45, 4);
    expect(mid.x).toBeCloseTo(W - 13 - 30 + 30 * 0.75, 4);
    expect(mid.y).toBeCloseTo(13 + 30 * 0.25, 4);
  });

  test('wraps like a closed offset-path, also backwards', () => {
    for (const d of [0, 123.4, 700, 1500]) {
      const a = pointOnPath(path, d);
      for (const b of [pointOnPath(path, d + path.length * 40), pointOnPath(path, d - path.length * 3)]) {
        expect(b.x).toBeCloseTo(a.x, 6);
        expect(b.y).toBeCloseTo(a.y, 6);
      }
    }
  });

  test('never leaves the inset rectangle and moves continuously', () => {
    let last = pointOnPath(path, 0);
    for (let d = 1; d <= path.length; d += 1) {
      const p = pointOnPath(path, d);
      expect(p.x).toBeGreaterThanOrEqual(13 - 1e-9);
      expect(p.x).toBeLessThanOrEqual(W - 13 + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(13 - 1e-9);
      expect(p.y).toBeLessThanOrEqual(H - 13 + 1e-9);
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThanOrEqual(1 + 1e-6);
      last = p;
    }
  });

  test('the head-up spider faces its way, and turns about walking backwards', () => {
    expect(crawlerTurn(0, false)).toBe(90);
    expect(crawlerTurn(0, true)).toBe(-90);
  });
});

describe('sitter (67.7, 67.8)', () => {
  const spec: SitterSpec = { behavior: 'sitter', kind: 'orb', left: false, rotate: 40, home: { x: 60, y: 30 } };

  test('bolts to the corner in 0.28 s, then comes back over 1.8 s after 2.6 to 5.2 s', () => {
    const brain = createSitter(spec, rng(3));
    expect(brain.tick(0)).toBeNull();
    expect(brain.react(1000)).toEqual({ x: 5, y: 5, seconds: 0.28 });
    expect(brain.react(1100)).toBeNull();
    const back = brain.state.back - 1000;
    expect(back).toBeGreaterThanOrEqual(2600);
    expect(back).toBeLessThanOrEqual(5200);
    expect(brain.tick(brain.state.back)).toBeNull();
    expect(brain.tick(brain.state.back + 1)).toEqual({ x: 60, y: 30, seconds: 1.8 });
    expect(brain.react(9000)).not.toBeNull();
  });
});

describe('legs (67.1)', () => {
  const joints = [
    [2, 3],
    [10, -4],
    [18, 6],
  ] as const;

  test('a still leg is its drawn path', () => {
    expect(steppedLeg(joints, 0)).toBe('M2 3L10 -4L18 6');
    expect(legSwing('a', false, 0.7)).toBe(0);
  });

  test('a stepping leg turns about its hip, the two gaits in opposite phase', () => {
    expect(legSwing('a', true, 0)).toBe(-12);
    expect(legSwing('b', true, 0)).toBe(12);
    expect(legSwing('a', true, 1)).toBe(12);
    const nums = steppedLeg(joints, 12).match(/-?[\d.e-]+/g)?.map(Number) ?? [];
    expect(nums.slice(0, 2)).toEqual([2, 3]);
    expect(Math.hypot(nums[2] - 2, nums[3] - 3)).toBeCloseTo(Math.hypot(8, -7), 6);
    expect(Math.hypot(nums[4] - 2, nums[5] - 3)).toBeCloseTo(Math.hypot(16, 3), 6);
  });
});
