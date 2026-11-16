import { createGate } from './rarityGate';

describe('rarityGate', () => {
  it('lets an effect through below p, then holds that kind quiet for its spell', () => {
    let t = 0;
    const draws = [0.1, 0.5, 0.1, 0.1, 0.2];
    const gate = createGate({ rng: () => draws.shift() ?? 0, now: () => t });
    expect(gate.ask('dust', 0.3, 9000, 24000)).toBe(true); // draw 0.1, then 0.5 for the spell
    expect(gate.quietUntil('dust')).toBe(9000 + 0.5 * 15000);
    t = 16000;
    expect(gate.ask('dust', 0.3, 9000, 24000)).toBe(false); // still quiet: no draw taken
    expect(gate.ask('spiders', 0.3, 30000, 75000)).toBe(true); // another kind is not held
    t = 16500;
    expect(gate.ask('dust', 0.3, 9000, 24000)).toBe(true); // the spell is over: draw 0.2
  });

  it('refuses a draw at or above p', () => {
    const gate = createGate({ rng: () => 0.3, now: () => 0 });
    expect(gate.ask('dust', 0.3, 9000, 24000)).toBe(false);
    expect(gate.quietUntil('dust')).toBe(0);
  });
});
