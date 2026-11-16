import {
    LIQUID_EVERY_MS,
    LIQUID_FRAME_MS,
    LIQUID_MAX_RUNS,
    blankPicture,
    canvasMetrics,
    createLiquidItem,
    createLiquidQuality,
    drawItem,
    inLiquidArea,
    liquidPad,
    liquidScale,
    liquidSeed,
    measureItem,
    noteDrawnFrame,
    runFrame,
    shadedRows,
    stepBar,
    type BloodItem,
    type CandleItem,
    type LiquidItem,
    type LiquidLayout,
} from './liquidElement';
import { createRand, nextRandom, reach } from './liquidSim';

const BUTTON: LiquidLayout = { width: 200, height: 52, wax: 52, radius: 16, rev: 1 };
const BAR: LiquidLayout = { width: 300, height: 11, wax: 11, radius: 0, rev: 1 };
const CANDLE: LiquidLayout = { width: 40, height: 90, wax: 54, radius: 0, rev: 1 };

function frame(it: LiquidItem, now: number, layout: LiquidLayout, over: { calm?: boolean; target?: number; quality?: number } = {}) {
  return runFrame(it, { now, calm: over.calm ?? false, target: over.target ?? 0.5, quality: over.quality ?? 1, layout });
}

function blood(it: LiquidItem): BloodItem {
  if (it.kind === 'candle') throw new Error('not blood');
  return it;
}

function candle(it: LiquidItem): CandleItem {
  if (it.kind !== 'candle') throw new Error('not a candle');
  return it;
}

describe('Liquid_Element seeds and set-up (70.2)', () => {
  test('seeds, padding and scale follow liquid.js', () => {
    expect(liquidSeed('button', 2)).toBe(334);
    expect(liquidSeed('small', 0)).toBe(300);
    expect(liquidSeed('groove', 1)).toBe(931);
    expect(liquidSeed('candle', 3)).toBe(89);
    expect(liquidPad('button')).toEqual([8, 5, 8, 84]);
    expect(liquidPad('small')).toEqual([8, 5, 8, 70]);
    expect(liquidPad('bar')).toEqual([4, 3, 4, 58]);
    expect(liquidPad('candle')).toEqual([18, 18, 18, 10]);
    expect(liquidScale(1)).toBe(1.5);
    expect(liquidScale(1.75)).toBe(1.75);
    expect(liquidScale(3)).toBe(2);
  });

  test("a button's clock is the first draw of its generator, and it gets 3 to 4 drips inside its corners", () => {
    for (let i = 0; i < 20; i++) {
      const it = blood(createLiquidItem('button', i));
      expect(it.time).toBe(nextRandom(createRand(300 + i * 17)) * 50);
      expect(measureItem(it, BUTTON)).toBe(true);
      expect(it.sim.drips.length).toBeGreaterThanOrEqual(3);
      expect(it.sim.drips.length).toBeLessThanOrEqual(4);
      for (const d of it.sim.drips) {
        expect(d.x).toBeGreaterThanOrEqual(8 + 16 * 0.7);
        expect(d.x).toBeLessThanOrEqual(8 + 200 - 16 * 0.7);
      }
      expect(it.w).toBe(216);
      expect(it.h).toBe(52 + 5 + 84);
    }
  });

  test('a small button gets 1 to 2 drips; a measure again keeps the drips where they are', () => {
    for (let i = 0; i < 20; i++) {
      const it = blood(createLiquidItem('small', i));
      measureItem(it, { ...BUTTON, height: 36 });
      const xs = it.sim.drips.map((d) => d.x);
      expect(xs.length).toBeGreaterThanOrEqual(1);
      expect(xs.length).toBeLessThanOrEqual(2);
      measureItem(it, { ...BUTTON, height: 36 });
      expect(it.sim.drips.map((d) => d.x)).toEqual(xs);
    }
  });

  test('a bar has 1 drip, and sometimes a second 20 % to 75 % along the column', () => {
    let seconds = 0;
    for (let i = 0; i < 60; i++) {
      const it = blood(createLiquidItem('bar', i));
      expect([1, 2]).toContain(it.sim.drips.length);
      if (it.sim.drips.length === 2) {
        seconds++;
        expect(it.at[1]).toBeGreaterThanOrEqual(0.2);
        expect(it.at[1]).toBeLessThanOrEqual(0.75);
      }
    }
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThan(60);
  });

  test('a groove sits 3 pt inside its track; a candle with no size is not measured', () => {
    const groove = blood(createLiquidItem('groove', 0));
    measureItem(groove, { ...BAR, height: 14 });
    expect(groove.tw).toBe(294);
    expect(groove.th).toBe(8);
    const it = candle(createLiquidItem('candle', 0));
    expect(measureItem(it, { ...CANDLE, wax: 0 })).toBe(false);
    expect(measureItem(it, CANDLE)).toBe(true);
    expect(it.body).toEqual([18, 18 + 90 - 54, 40, 54]);
    const wax = it.wax;
    measureItem(it, { ...CANDLE, wax: 54.5 });
    expect(it.wax).toBe(wax);
    measureItem(it, { ...CANDLE, wax: 30 });
    expect(it.wax).not.toBe(wax);
  });
});

describe('Liquid_Element frames (70.3, 70.6, 70.8, 71.5)', () => {
  test('a bar eases toward its target by (target - width) x min(1, 1.5 dt)', () => {
    const it = blood(createLiquidItem('bar', 0));
    measureItem(it, BAR);
    stepBar(it, 0.1, 0.8);
    expect(it.frac).toBeCloseTo(0.8 * 0.15, 10);
    expect(it.bw).toBeCloseTo(300 * 0.12, 10);
    stepBar(it, 1, 0.8);
    expect(it.frac).toBe(0.8);
  });

  test("a bar's drips do not start until the column is wider than 1.2 x the tube's height", () => {
    const it = blood(createLiquidItem('bar', 0));
    measureItem(it, BAR);
    const before = JSON.stringify(it.sim.drips);
    stepBar(it, 0.01, 0.04); // 300 x 0.04 x 0.015 pt: far under 13.2 pt
    expect(JSON.stringify(it.sim.drips.map((d) => ({ ...d, x: 0 })))).toBe(
      JSON.stringify(JSON.parse(before).map((d: object) => ({ ...d, x: 0 }))),
    );
  });

  test('frames closer than 30 ms are skipped, and bars and candles redraw at most every 50 ms', () => {
    for (const [kind, layout] of [
      ['bar', BAR],
      ['candle', CANDLE],
    ] as const) {
      const it = createLiquidItem(kind, 0);
      expect(frame(it, 1000, layout).draw).toBe(true);
      expect(frame(it, 1000 + LIQUID_FRAME_MS - 1, layout).draw).toBe(false);
      expect(frame(it, 1032, layout).draw).toBe(false); // 32 ms after the last picture
      // the next frame it takes is 32 ms later again: 64 ms after the last picture
      expect(frame(it, 1032 + 32, layout).draw).toBe(true);
      expect(1064 - 1000).toBeGreaterThanOrEqual(LIQUID_EVERY_MS);
    }
  });

  test('a still button keeps its last picture until a drip moves (70.6)', () => {
    const it = blood(createLiquidItem('button', 0));
    expect(frame(it, 1000, BUTTON).draw).toBe(true); // the first picture
    for (const d of it.sim.drips) d.t = 100;
    let now = 1000;
    let still = 0;
    // while every drip waits, the picture is kept
    for (let k = 0; k < 20; k++) {
      now += 33;
      if (!frame(it, now, BUTTON).draw) still++;
    }
    expect(still).toBe(20);
    // once a drip swells, every frame it takes draws
    for (const d of it.sim.drips) d.t = 0;
    now += 33;
    frame(it, now, BUTTON);
    now += 33;
    expect(frame(it, now, BUTTON).draw).toBe(true);
  });

  test('a lower quality draws again at once', () => {
    const it = createLiquidItem('candle', 0);
    expect(frame(it, 1000, CANDLE).draw).toBe(true);
    expect(frame(it, 1031, CANDLE, { quality: 0.75 }).draw).toBe(true);
  });

  test('under the Motion_Policy each element is drawn once in its rest pose (71.5)', () => {
    const it = blood(createLiquidItem('bar', 1));
    expect(frame(it, 1000, BAR, { calm: true, target: 0.6 }).draw).toBe(true);
    expect(it.frac).toBe(0.6);
    expect(it.sim.drips.every((d) => d.phase === 'rest' && d.len > 0)).toBe(true);
    const pose = JSON.stringify(it.sim);
    for (let now = 1100; now < 3000; now += 100) expect(frame(it, now, BAR, { calm: true, target: 0.6 }).draw).toBe(false);
    expect(JSON.stringify(it.sim)).toBe(pose);
    // a new measure (or a new canvas) draws the same pose again
    expect(frame(it, 5000, BAR, { calm: true, target: 0.6 }).draw).toBe(true);
    expect(JSON.stringify(it.sim)).toBe(pose);
    // motion back on: the drips wait again from empty
    frame(it, 5100, BAR, { target: 0.6 });
    expect(it.sim.drips.every((d) => d.phase === 'wait')).toBe(true);
  });

  test("a candle's clock stops under the Motion_Policy", () => {
    const it = createLiquidItem('candle', 0);
    frame(it, 1000, CANDLE, { calm: true });
    const time = it.time;
    frame(it, 1500, CANDLE, { calm: true });
    expect(it.time).toBe(time);
    frame(it, 2000, CANDLE);
    expect(it.time).toBeCloseTo(time + 0.3, 10); // a long gap carries at most 0.3 s
  });
});

describe('Liquid_Element pictures (70.4, 70.7, 70.12)', () => {
  test('at most 6 drips and 6 drops reach the shader', () => {
    const it = blood(createLiquidItem('button', 0));
    measureItem(it, BUTTON);
    for (let k = 0; k < 10; k++) it.sim.drops.push({ x: 20, y: 4, r: 2, vy: 0, far: 60 });
    const pic = drawItem(it, 2, 1, 3);
    expect(pic.uniforms.uD).toHaveLength(LIQUID_MAX_RUNS * 4);
    expect(pic.uniforms.uDb).toHaveLength(LIQUID_MAX_RUNS);
    expect(pic.uniforms.uP).toHaveLength(LIQUID_MAX_RUNS * 3);
    expect(Object.keys(pic.uniforms).sort()).toEqual(Object.keys(blankPicture('button').uniforms).sort());
  });

  test('a button shades only down to the lowest row its runs reach', () => {
    const it = blood(createLiquidItem('button', 0));
    measureItem(it, BUTTON);
    const px = 2;
    const pic = drawItem(it, 2, 1, 2);
    const rows = reach(it.sim, it.h, 5 + 52, 15);
    expect(rows).toBe(72);
    expect(pic.rows).toBe(shadedRows(rows, it.h, px) / 2);
    expect(pic.rows).toBeLessThan(pic.height);
    it.sim.drops.push({ x: 20, y: 30, r: 2, vy: 0, far: 80 });
    expect(drawItem(it, 2, 1, 2).rows).toBe(5 + 52 + 30 + 2 + 4);
  });

  test('a bar under 1 pt shades nothing; a candle shades all of its picture', () => {
    const bar = blood(createLiquidItem('bar', 0));
    measureItem(bar, BAR);
    expect(drawItem(bar, 2, 1, 2).rows).toBe(0);
    const it = candle(createLiquidItem('candle', 0));
    measureItem(it, CANDLE);
    const pic = drawItem(it, 2, 1, 2);
    expect(pic.rows).toBe(pic.height);
    expect(pic.uniforms.uFlick).toBeCloseTo(0.9 + 0.1 * Math.sin(it.time * 9.1) * Math.sin(it.time * 5.3), 12);
    expect(pic.uniforms.uR).toHaveLength(32);
    expect(Object.keys(pic.uniforms).sort()).toEqual(Object.keys(blankPicture('candle').uniforms).sort());
  });

  test('the canvas is drawn at scale x quality device px and scaled back to layout size', () => {
    expect(canvasMetrics(100, 50, 2, 1, 3)).toEqual({ width: 200 / 3, height: 100 / 3, unit: 2 / 3, px: 2 });
    const low = canvasMetrics(100, 50, 2, 0.55, 3);
    expect(low.px).toBeCloseTo(1.1, 12);
    expect(low.width).toBe(110 / 3);
  });
});

describe('Liquid quality (70.9)', () => {
  test('steps 1 → 0.75 → 0.55 after more than 40 slow drawn frames, and never back up', () => {
    const s = createLiquidQuality();
    let now = 0;
    const run = (gap: number, frames: number) => {
      for (let k = 0; k < frames; k++) {
        now += gap;
        noteDrawnFrame(s, now, gap);
      }
    };
    run(60, 10);
    expect(s.quality).toBe(1);
    run(60, 60);
    expect(s.quality).toBe(0.75);
    run(60, 80);
    expect(s.quality).toBe(0.55);
    run(60, 200);
    expect(s.quality).toBe(0.55);
    run(16, 500);
    expect(s.quality).toBe(0.55);
  });

  test('counts a frame once however many elements drew in it, and ignores long pauses', () => {
    const s = createLiquidQuality();
    for (let k = 1; k <= 200; k++) {
      noteDrawnFrame(s, k * 10, 300);
    }
    expect(s.quality).toBe(1);
    expect(s.pace).toBe(16.7);
    noteDrawnFrame(s, 5000, 60);
    const pace = s.pace;
    noteDrawnFrame(s, 5000, 60);
    expect(s.pace).toBe(pace);
  });

  test('fast frames do not lower it', () => {
    const s = createLiquidQuality();
    for (let k = 1; k <= 400; k++) noteDrawnFrame(s, k * 33, 33);
    expect(s.quality).toBe(1);
  });
});

describe('Liquid area (70.5)', () => {
  test('the visible area plus 60 pt', () => {
    const r = (pageY: number) => ({ pageX: 20, pageY, width: 300, height: 52 });
    expect(inLiquidArea(r(100), 390, 844)).toBe(true);
    expect(inLiquidArea(r(844 + 59), 390, 844)).toBe(true);
    expect(inLiquidArea(r(844 + 60), 390, 844)).toBe(false);
    expect(inLiquidArea(r(-52 - 59), 390, 844)).toBe(true);
    expect(inLiquidArea(r(-52 - 60), 390, 844)).toBe(false);
  });
});
