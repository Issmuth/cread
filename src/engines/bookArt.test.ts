import type { CoverStrip } from '@/domain';

import { coverWindow, DEFAULT_STRIP, makeSpine, spineWidth } from './bookArt';

const BASE = { title: 'Moby-Dick', pages: 635, h: 144, colours: ['#231f20', '#85b8cc'] as const };
const STRIP: CoverStrip = { x: 0.85, y: 0.4, zoom: 1.3, aspect: 0.65, cloth: '#7a3b2e', ink: '#e8d9b0' };

describe('makeSpine', () => {
  it('shows a spine image as it is when the book comes with one, cover or not', () => {
    const spine = makeSpine({ ...BASE, spine: { kind: 'url', uri: 'https://example.test/s.jpg' }, cover: { kind: 'url', uri: 'https://example.test/c.jpg' }, strip: STRIP });
    expect(spine.art).toEqual({ kind: 'spine', image: { kind: 'url', uri: 'https://example.test/s.jpg' } });
    expect([spine.cloth, spine.titleColour]).toEqual(['#231f20', '#85b8cc']);
    expect(spine.w).toBe(spineWidth(635));
  });

  it("cuts a spine-less book's Spine from its cover, inked from the strip", () => {
    const spine = makeSpine({ ...BASE, cover: { kind: 'catalogue', key: 'mobydick', ext: 'jpg' }, strip: STRIP });
    expect(spine.art).toEqual({ kind: 'cover', cover: { kind: 'catalogue', key: 'mobydick', ext: 'jpg' }, strip: STRIP });
    expect([spine.cloth, spine.titleColour]).toEqual(['#7a3b2e', '#e8d9b0']);
  });

  it('cuts at the left edge when no strip was worked out, in the given colours', () => {
    const spine = makeSpine({ ...BASE, cover: { kind: 'url', uri: 'https://example.test/c.jpg' } });
    expect(spine.art).toEqual({ kind: 'cover', cover: { kind: 'url', uri: 'https://example.test/c.jpg' } });
    expect(spine.cloth).toBe('#231f20');
  });

  it('is plain cloth with neither picture', () => {
    expect(makeSpine(BASE).art).toBeUndefined();
  });
});

describe('coverWindow', () => {
  it("centres the window on the Spine at the strip's zoom, within the cover", () => {
    const win = coverWindow(STRIP, 30, 140);
    expect(win.height).toBeCloseTo(182);
    expect(win.width).toBeCloseTo(182 * 0.65);
    // x 0.85 of 118.3 is 100.6, minus half the Spine: −85.6, inside [30 − 118.3, 0]
    expect(win.left).toBeCloseTo(15 - 0.85 * win.width);
    expect(win.top).toBeCloseTo(70 - 0.4 * 182);
  });

  it("keeps the cover's edge on the Spine's edge rather than show past it", () => {
    expect(coverWindow({ ...STRIP, x: 1, y: 1 }, 30, 140)).toMatchObject({ left: 30 - 182 * 0.65, top: 140 - 182 });
    expect(coverWindow(undefined, 30, 140)).toMatchObject({ left: 0, top: 0, height: 140, width: 140 * DEFAULT_STRIP.aspect });
  });

  it('never draws the cover narrower than the Spine', () => {
    expect(coverWindow({ ...STRIP, zoom: 1, aspect: 0.2 }, 40, 140).width).toBe(40);
  });
});
