import {
  BOOK_SIZE,
  bookSpot,
  DIALOG_MARGIN,
  dialogSide,
  dialogTop,
  HOLE_PAD,
  inBand,
  litHole,
  litHoles,
  plateSide,
  revealOffset,
  sameHoles,
  unionHole,
  type GuideFrame,
} from './guideLayout';

const frame: GuideFrame = { width: 393, height: 852, top: 40, bottom: 24 };
const DIALOG_H = 190;

describe('litHole', () => {
  test('lights the target with room round it, rounded to its height', () => {
    expect(litHole({ x: 300, y: 50, width: 80, height: 40 })).toEqual({
      x: 300 - HOLE_PAD,
      y: 50 - HOLE_PAD,
      width: 80 + 2 * HOLE_PAD,
      height: 40 + 2 * HOLE_PAD,
      radius: 20,
    });
  });

  test('lights only the named part (the reader page right edge)', () => {
    const hole = litHole({ x: 0, y: 0, width: 400, height: 800 }, { x0: 0.7, x1: 1, y0: 0.1, y1: 0.5 }, 22);
    expect(hole.x).toBeCloseTo(280 - HOLE_PAD);
    expect(hole.width).toBeCloseTo(120 + 2 * HOLE_PAD);
    expect(hole.y).toBeCloseTo(80 - HOLE_PAD);
    expect(hole.radius).toBe(22);
  });
});

describe('several holes (the reader tap zones)', () => {
  const page = { x: 0, y: 0, width: 400, height: 800 };
  const holes = litHoles(page, [
    { x0: 0, x1: 0.3, y0: 0.1, y1: 0.6 },
    { x0: 0.7, x1: 1, y0: 0.1, y1: 0.6 },
  ]);

  test('one hole per part, and Folio places itself round both', () => {
    expect(holes).toHaveLength(2);
    const all = unionHole(holes);
    expect(all?.x).toBeCloseTo(-HOLE_PAD);
    expect(all?.width).toBeCloseTo(400 + 2 * HOLE_PAD);
    expect(litHoles(page)).toHaveLength(1);
    expect(unionHole([])).toBeNull();
  });

  test('a target that moved more than a point and a half is a new place', () => {
    expect(sameHoles(holes, holes.map((h) => ({ ...h, y: h.y + 1 })))).toBe(true);
    expect(sameHoles(holes, holes.map((h) => ({ ...h, y: h.y + 30 })))).toBe(false);
    expect(sameHoles(holes, holes.slice(1))).toBe(false);
  });
});

describe('dialog and Folio', () => {
  test('a target high on the screen puts the dialog at the bottom, and one low at the top', () => {
    const high = litHole({ x: 300, y: 50, width: 80, height: 40 });
    const low = litHole({ x: 20, y: 760, width: 353, height: 64 });
    expect(dialogSide(high, frame)).toBe('bottom');
    expect(dialogSide(low, frame)).toBe('top');
    expect(dialogSide(null, frame)).toBe('bottom');
    expect(dialogTop('bottom', DIALOG_H, frame)).toBe(852 - 24 - DIALOG_MARGIN - DIALOG_H);
  });

  test('Folio hovers just below a high target, inside the screen, leaning and looking up at it', () => {
    const hole = litHole({ x: 330, y: 50, width: 60, height: 40 });
    const top = dialogTop('bottom', DIALOG_H, frame);
    const spot = bookSpot(hole, 'bottom', { top, height: DIALOG_H }, frame);
    expect(spot.y - BOOK_SIZE.height / 2).toBeGreaterThan(hole.y + hole.height);
    expect(spot.x + BOOK_SIZE.width / 2).toBeLessThanOrEqual(frame.width);
    expect(spot.lookY).toBeLessThan(0);
    expect(spot.lookX).toBeGreaterThan(0);
    expect(spot.tilt).toBeGreaterThan(0);
    // the plate stands on the other side of the dialog
    expect(plateSide(spot, frame)).toBe('left');
  });

  test('Folio never sits further onto the dialog than a perch on its edge', () => {
    const hole = litHole({ x: 20, y: 300, width: 353, height: 300 });
    const top = dialogTop('bottom', DIALOG_H, frame);
    const spot = bookSpot(hole, 'bottom', { top, height: DIALOG_H }, frame);
    expect(spot.y + BOOK_SIZE.height / 2).toBeLessThanOrEqual(top + 14);
  });

  test('above a low target Folio leans its foot toward it', () => {
    const hole = litHole({ x: 20, y: 760, width: 353, height: 64 });
    const top = dialogTop('top', DIALOG_H, frame);
    const spot = bookSpot(hole, 'top', { top, height: DIALOG_H }, frame);
    expect(spot.y + BOOK_SIZE.height / 2).toBeLessThan(hole.y);
    expect(spot.y - BOOK_SIZE.height / 2).toBeGreaterThanOrEqual(top + DIALOG_H - 14);
    expect(spot.lookY).toBeGreaterThan(0);
  });

  test('the greeting puts a larger Folio over the middle of the dialog', () => {
    const top = dialogTop('bottom', DIALOG_H, frame);
    const spot = bookSpot(null, 'bottom', { top, height: DIALOG_H }, frame);
    expect(spot.x).toBe(frame.width / 2);
    expect(spot.scale).toBeGreaterThan(1);
    expect(spot.y).toBeLessThan(top);
  });
});

describe('scrolling a target into view', () => {
  const band = { top: 58, bottom: 852 - 112 };

  test('a target in the clear band needs no scroll; one below it does', () => {
    expect(inBand({ x: 20, y: 300, width: 300, height: 100 }, band, frame)).toBe(true);
    expect(inBand({ x: 20, y: 800, width: 300, height: 100 }, band, frame)).toBe(false);
    expect(inBand({ x: 20, y: 300, width: 0, height: 0 }, band, frame)).toBe(false);
  });

  test('the scroll brings the target a third of the way down the band', () => {
    const third = (band.bottom - band.top) / 3;
    expect(revealOffset(1200, band)).toBeCloseTo(1200 - band.top - third);
    expect(revealOffset(100, band)).toBe(0);
  });
});
