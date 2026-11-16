import {
    BLOOD,
    advanceBlood,
    atRest,
    createBloodSim,
    createRand,
    hurry,
    makeDrip,
    makeWax,
    nextRandom,
    reach,
    runRoom,
    stepWax,
    subSteps,
    type DripPhase,
} from './liquidSim';
import { rng } from './rng';

describe('liquidSim', () => {
  it('draws the same sequence as rng(seed)', () => {
    const a = rng(300);
    const b = createRand(300);
    for (let i = 0; i < 50; i++) expect(nextRandom(b)).toBe(a());
  });

  it('splits long frames into equal steps of at most 0.034 s, capped at 0.3 s', () => {
    expect(subSteps(0.016)).toEqual({ n: 1, h: 0.016 });
    expect(subSteps(0.1)).toEqual({ n: 3, h: 0.1 / 3 });
    expect(subSteps(2)).toEqual({ n: 9, h: 0.3 / 9 });
    expect(subSteps(Number.NaN)).toEqual({ n: 1, h: 0 });
  });

  it('runs a drip through every phase, drops a bead and comes back to wait', () => {
    const sim = createBloodSim(317, BLOOD.button);
    sim.drips.push(makeDrip(sim.R, sim.cfg, 20));
    hurry(sim.drips, sim.R);
    const seen = new Set<DripPhase>();
    let dropped = false;
    for (let i = 0; i < 2000 && !(dropped && sim.drips[0].phase === 'wait'); i++) {
      advanceBlood(sim, 1 / 60, false);
      seen.add(sim.drips[0].phase);
      if (sim.drops.length) dropped = true;
      expect(sim.drips[0].bead).toBeLessThanOrEqual(Math.max(sim.drips[0].beadTo, 0.05));
    }
    expect([...seen]).toEqual(expect.arrayContaining(['swell', 'run', 'pinch', 'recoil', 'wait']));
    expect(dropped).toBe(true);
    expect(reach(sim, 200, 50, 15)).toBeGreaterThanOrEqual(65);
  });

  it('holds the rest pose while calm and steps nothing', () => {
    const sim = createBloodSim(900, BLOOD.bar);
    sim.drips.push(makeDrip(sim.R, sim.cfg, 10));
    expect(advanceBlood(sim, 0.1, true)).toBe(true);
    const pose = { ...sim.drips[0] };
    expect(pose.phase).toBe('rest');
    expect(advanceBlood(sim, 0.1, true)).toBe(false);
    expect(sim.drips[0]).toEqual(pose);
    expect(atRest(sim)).toBe(true);
  });

  it('is deterministic for a seed', () => {
    const run = () => {
      const wax = makeWax(createRand(63), 30, 80);
      for (let i = 0; i < 600; i++) stepWax(wax, 0.05);
      return wax;
    };
    expect(run()).toEqual(run());
  });

  it('keeps wax runs within their room and at most 2 full at once', () => {
    const wax = makeWax(createRand(50), 26, 60);
    for (let i = 0; i < 3000; i++) {
      stepWax(wax, 0.034);
      for (const r of wax.runs) {
        if (r.state === 'free') continue;
        expect(r.len).toBeGreaterThanOrEqual(0);
        expect(r.len).toBeLessThanOrEqual(r.to);
        expect(r.to).toBeLessThanOrEqual(runRoom(wax, r.x) + 1e-9);
        expect(r.heat).toBeGreaterThanOrEqual(0);
        expect(r.heat).toBeLessThanOrEqual(1);
      }
      expect(wax.runs.filter((r) => r.state !== 'free' && r.full && r.len >= r.to - 1e-9).length).toBeLessThanOrEqual(2);
    }
  });
});
