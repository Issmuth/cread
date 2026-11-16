import { CLOSED_SHIFT, revealOffset, SHEET_MS, sheetShift, TOP_GAP } from './sheetLayout';
import { createSheetRegistry } from './sheetRegistry';

describe('sheet registry (16.10)', () => {
  test('closeTop closes the latest open sheet first and reports whether it closed one', () => {
    const registry = createSheetRegistry();
    const closed: string[] = [];
    registry.add(() => closed.push('club'));
    registry.add(() => closed.push('friend'));

    expect(registry.closeTop()).toBe(true);
    expect(closed).toEqual(['friend']);
    expect(registry.closeTop()).toBe(true);
    expect(closed).toEqual(['friend', 'club']);
    expect(registry.closeTop()).toBe(false);
    expect(registry.isOpen()).toBe(false);
  });

  test('a sheet is forgotten before its close runs, so a second back press reaches the navigator', () => {
    const registry = createSheetRegistry();
    // An owner that ignores the close request.
    registry.add(() => undefined);
    expect(registry.closeTop()).toBe(true);
    expect(registry.closeTop()).toBe(false);
  });

  test('remove forgets one sheet, ignores unknown ids and notifies subscribers', () => {
    const registry = createSheetRegistry();
    const listener = jest.fn();
    const unsubscribe = registry.subscribe(listener);
    const a = registry.add(() => undefined);
    registry.add(() => undefined);
    registry.remove(a);
    registry.remove(a);
    registry.remove(999);
    expect(registry.count()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(3);
    unsubscribe();
    registry.closeTop();
    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('sheet layout (18.2, 18.9)', () => {
  test('the Prototype timing and limits', () => {
    expect(SHEET_MS).toBe(320);
    expect(CLOSED_SHIFT).toBe(1.05);
    expect(TOP_GAP).toBe(36);
  });

  test('closed is 105 % of the sheet height lower, open is no shift', () => {
    expect(sheetShift(0, 200)).toBeCloseTo(210);
    expect(sheetShift(1, 200)).toBe(0);
    expect(sheetShift(0.5, 200)).toBeCloseTo(105);
  });

  test('revealOffset scrolls a field into the viewport only when it is not fully shown', () => {
    // Viewport 0..300.
    expect(revealOffset(100, 44, 0, 300)).toBeNull();
    // Below the viewport: scroll until its bottom edge is at the viewport bottom.
    expect(revealOffset(400, 44, 0, 300)).toBe(144);
    // Above the viewport: scroll to its top.
    expect(revealOffset(20, 44, 100, 300)).toBe(20);
    // Taller than the viewport: show its top.
    expect(revealOffset(400, 500, 0, 300)).toBe(400);
  });
});
