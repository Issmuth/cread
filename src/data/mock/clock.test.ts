import { DEMO_NOW } from '../../../jest/demoDate';

import { createLiveClock, createMockClock, createPinnedClock, defaultClockMode, demoInstant, createServerFollowingClock } from './clock';

const HOUR = 3_600_000;

describe('Mock_Clock', () => {
  test('the Demo_Date is 09:41 local time on Tuesday 13 April 2027, as the Test_Suite pins it', () => {
    const d = new Date(demoInstant());
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getDay(), d.getHours(), d.getMinutes()]).toEqual([
      2027, 3, 13, 2, 9, 41,
    ]);
    expect(demoInstant()).toBe(DEMO_NOW);
  });

  test('a pinned clock stays at the Demo_Date while the device clock moves', () => {
    const clock = createPinnedClock();
    jest.setSystemTime(DEMO_NOW + 5 * HOUR);
    expect(clock.mode).toBe('pinned');
    expect(clock.now()).toBe(DEMO_NOW);
    expect(clock.today()).toBe('2027-04-13');
  });

  test('a pinned clock moves only when set or advanced', () => {
    const clock = createPinnedClock();
    clock.advance(15 * HOUR);
    expect(clock.today()).toBe('2027-04-14');
    clock.set(new Date(2027, 3, 1, 8, 0).getTime());
    expect(clock.today()).toBe('2027-04-01');
  });

  test('a live clock follows the device clock', () => {
    const clock = createLiveClock();
    expect(clock.mode).toBe('live');
    expect(clock.now()).toBe(DEMO_NOW);
    jest.setSystemTime(DEMO_NOW + 24 * HOUR);
    expect(clock.now()).toBe(DEMO_NOW + 24 * HOUR);
    expect(clock.today()).toBe('2027-04-14');
  });

  test('development builds default to pinned, production builds to live', () => {
    expect(defaultClockMode(true)).toBe('pinned');
    expect(defaultClockMode(false)).toBe('live');
    expect(createMockClock('pinned').mode).toBe('pinned');
    expect(createMockClock('live').mode).toBe('live');
    expect(createMockClock().mode).toBe(defaultClockMode());
  });
});

describe('createServerFollowingClock (found on a device)', () => {
  it("reads the device clock plus the server's offset, and says when that moved by a minute", () => {
    let device = 1_000_000;
    const clock = createServerFollowingClock(() => device);
    expect(clock.now()).toBe(1_000_000);
    // Staging pinned months ahead: the clock jumps to it
    expect(clock.observe(1807598460000)).toBe(true);
    expect(clock.now()).toBe(1807598460000);
    device += 5_000;
    expect(clock.now()).toBe(1807598465000);
    // network time is not a move
    expect(clock.observe(1807598466000)).toBe(false);
    expect(clock.mode).toBe('live');
  });
});
