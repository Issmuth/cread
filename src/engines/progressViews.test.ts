import type { Race, RaceReader, ReaderSummary } from '../domain';

import {
  byRacePosition,
  dayAndMonth,
  daysLeftInMonth,
  feedWhen,
  goalView,
  hoursLeftToday,
  lapsedView,
  lowerFirst,
  minutesToCheckpoint,
  monthCalendar,
  nextStreakSeal,
  numberWord,
  percentRead,
  questShown,
  raceNote,
  runningRaceOn,
  trackShares,
} from './progressViews';

/** 09:41 local, Tuesday 13 April 2027 (the Demo_Date). */
const DEMO = new Date(2027, 3, 13, 9, 41).getTime();
const HOUR = 3_600_000;

const reader = (id: string, self = false): ReaderSummary => ({
  id,
  name: id,
  avatar: self ? { kind: 'self' } : { kind: 'letter', letter: id.charAt(0).toUpperCase() },
});
const standing = (r: ReaderSummary, racePosition: number): RaceReader => ({
  reader: r,
  furthestPage: racePosition,
  racePosition,
  checkpointsPassed: 0,
  checkpointsMet: 0,
});

const me = reader('me', true);
const iris = reader('Irisftw');
const pixel = reader('PixelPioneer');
const marlow = reader('Marlow_reads');
const race: Race = {
  id: 'race-crime',
  bookId: 'crime',
  startedBy: iris.id,
  length: 'fourWeeks',
  rules: { evenStart: true, ghostPace: false },
  state: 'running',
  readers: [standing(pixel, 70), standing(me, 112), standing(marlow, 30), standing(iris, 158)],
  invited: [],
  markers: [{ page: 120, setBy: iris.id }, { page: 215 }, { page: 322 }],
};

describe('the current book well (27.3, 27.5)', () => {
  it('rounds the share read and the minutes to the next unpassed Checkpoint', () => {
    expect(percentRead(112, 430)).toBe(26);
    expect(percentRead(0, 0)).toBe(0);
    expect(minutesToCheckpoint(112, [100, 120, 215], 1.2)).toBe(9); // ⌊8 × 1.2⌋
    expect(minutesToCheckpoint(119.5, [120], 1)).toBe(1);
    expect(minutesToCheckpoint(300, [120, 215], 1.2)).toBeNull();
  });

  it('fills the ring to min(read, goal) / goal and counts the pages left', () => {
    expect(goalView(8, 20)).toEqual({ read: 8, goal: 20, pct: 40, left: 12, met: false });
    expect(goalView(25, 20)).toMatchObject({ pct: 100, left: 0, met: true });
  });
});

describe('quests (29.1, 29.3, 29.9)', () => {
  it('stops the count and bar at the target', () => {
    expect(questShown({ progress: 41, target: 60 }).pct).toBeCloseTo(68.33, 1);
    expect(questShown({ progress: 25, target: 20 })).toEqual({ progress: 20, target: 20, pct: 100 });
  });

  it('counts the hours to midnight and the days left in the month at the Demo_Date', () => {
    expect(hoursLeftToday(DEMO)).toBe(14);
    expect(daysLeftInMonth('2027-04-13')).toBe(17);
    expect(dayAndMonth('2027-05-03')).toEqual({ day: 3, month: 'May' });
  });
});

describe('the Race block (27.6, 27.11)', () => {
  it('finds the running race of the User on the book', () => {
    expect(runningRaceOn([race], 'crime')).toBe(race);
    expect(runningRaceOn([{ ...race, state: 'finished' }], 'crime')).toBeUndefined();
    expect(runningRaceOn([race], 'pride')).toBeUndefined();
  });

  it('orders the readers by Race_Position and names the reader just ahead', () => {
    expect(byRacePosition(race.readers).map((r) => r.reader.name)).toEqual(['Irisftw', 'me', 'PixelPioneer', 'Marlow_reads']);
    expect(raceNote(race)).toEqual({ kind: 'ahead', name: 'Irisftw', pages: 46, checkpoint: 120 });
    expect(raceNote({ ...race, markers: [] })).toMatchObject({ checkpoint: null });
    expect(raceNote({ ...race, readers: [standing(me, 200), standing(iris, 158)] })).toEqual({ kind: 'lead' });
  });

  it('places the fill, the pins and the markers as shares of the book', () => {
    const shares = trackShares(race, 430);
    expect(shares.fill).toBeCloseTo(26.05, 1);
    expect(shares.pins.find((p) => p.me)?.at).toBeCloseTo(26.05, 1);
    expect(shares.checkpoints[0]).toBeCloseTo(27.91, 1);
    expect(numberWord(race.readers.length)).toBe('four');
    expect(numberWord(30)).toBe('30');
  });
});

describe('the feed and inbox times (27.12, 30.1)', () => {
  it('words the detail line', () => {
    expect(feedWhen(DEMO - 2 * HOUR, 34, DEMO)).toEqual({ kind: 'pagesToday', pages: 34, ago: '2 h ago' });
    expect(feedWhen(new Date(2027, 3, 13, 7, 0).getTime(), undefined, DEMO)).toEqual({ kind: 'thisMorning' });
    expect(feedWhen(DEMO - 26 * HOUR, undefined, DEMO)).toEqual({ kind: 'ago', ago: 'Yesterday' });
    expect(lowerFirst('Yesterday')).toBe('yesterday');
  });
});

describe('the streak calendar and rows (28.10, 28.17)', () => {
  const lit = ['01', '02', '03', '04', '05', '06', '08', '09', '10', '11', '12'].map((d) => `2027-04-${d}`);
  const cal = monthCalendar('2027-04-13', lit, ['2027-04-07']);

  it('lays out April 2027 Monday first with the Prototype counts', () => {
    expect(cal.month).toBe('April');
    expect(cal.lead).toBe(3); // 1 April 2027 is a Thursday
    expect(cal.cells).toHaveLength(30);
    expect(cal.litCount).toBe(11);
    expect(cal.frozenCount).toBe(1);
    expect(cal.runs).toEqual([{ from: 1, to: 12 }]);
    expect(cal.cells[6]).toMatchObject({ day: 7, state: 'frozen' });
    expect(cal.cells[12]).toMatchObject({ day: 13, state: 'plain', today: true });
  });

  it('ignores days after today and names the next seal', () => {
    expect(monthCalendar('2027-04-05', lit, []).litCount).toBe(5);
    expect(nextStreakSeal(14)).toBe(30);
    expect(nextStreakSeal(6)).toBe(7);
    expect(nextStreakSeal(365)).toBeNull();
  });
});

describe('the Lapsed_Screen (28.11, 28.13, 28.16)', () => {
  const base = { current: 14, longest: 14, freezes: 2 };

  it('previews the morning after without an Open_Missed_Day', () => {
    expect(lapsedView({ ...base, openMissedDay: null, runBeforeOpen: 0 })).toEqual({
      open: false,
      days: 14,
      longestYet: true,
      freezes: 2,
      canSpend: false,
    });
  });

  it('shows the run before the Open_Missed_Day and allows a spend while a Freeze is in store', () => {
    const open = { ...base, current: 0, openMissedDay: '2027-04-12', runBeforeOpen: 9 };
    expect(lapsedView(open)).toMatchObject({ open: true, days: 9, longestYet: false, canSpend: true });
    expect(lapsedView({ ...open, freezes: 0 }).canSpend).toBe(false);
  });
});
