import {
  admittedDate,
  classicDays,
  COMFORT_AIDS,
  monthYear,
  nameStatus,
  readerNumber,
  reminderSlotOf,
  trimmedName,
  type NameCheck,
} from './onboardingSetup';

const FREE: NameCheck = { kind: 'answered', result: { free: true } };
const TAKEN: NameCheck = { kind: 'answered', result: { free: false } };
const NONE: ReadonlySet<string> = new Set();

describe('nameStatus', () => {
  it('asks for 3 letters before any check (22.3)', () => {
    expect(nameStatus(trimmedName('  ab  '), FREE, NONE)).toBe('short');
    expect(nameStatus('', { kind: 'failed' }, NONE)).toBe('short');
  });

  it('follows the Name_Check answer for 3 or more letters (22.4, 22.5, 22.14)', () => {
    expect(nameStatus('abc', FREE, NONE)).toBe('free');
    expect(nameStatus('clerval', TAKEN, NONE)).toBe('taken');
    expect(nameStatus('abc', { kind: 'pending' }, NONE)).toBe('checking');
    expect(nameStatus('abc', { kind: 'failed' }, NONE)).toBe('failed');
  });

  it('counts a name refused on save as taken, ignoring letter case (22.4)', () => {
    expect(nameStatus('Quillon', FREE, new Set(['quillon']))).toBe('taken');
  });
});

describe('reader card lines (22.1)', () => {
  it('formats the Seed_Data card', () => {
    expect(readerNumber(4217)).toBe('004217');
    expect(monthYear('2027-03-30')).toBe('March 2027');
    expect(admittedDate('2027-03-30')).toBe('30 Mar 2027');
    expect(admittedDate('2027-04-09')).toBe('9 Apr 2027');
  });
});

describe('classicDays (23.3)', () => {
  it('rounds 300 / pages up', () => {
    expect([5, 10, 20, 40].map((n) => classicDays(n as 5 | 10 | 20 | 40))).toEqual([60, 30, 15, 8]);
  });
});

describe('COMFORT_AIDS (23.6 to 23.8)', () => {
  it('sets the typeface, spacing, line focus and read aloud of each comfort', () => {
    expect(COMFORT_AIDS.classic).toEqual({ typeface: 'literata', spacing: 'normal', lineFocus: false, readAloud: false });
    expect(COMFORT_AIDS.open).toEqual({ typeface: 'atkinson', spacing: 'wide', lineFocus: false, readAloud: false });
    expect(COMFORT_AIDS.guided).toEqual({ typeface: 'lexend', spacing: 'wide', lineFocus: true, readAloud: true });
  });
});

describe('reminderSlotOf (24.4, 26.1)', () => {
  it('selects the option of the saved time, or Evening', () => {
    expect(reminderSlotOf('07:30')).toBe('morning');
    expect(reminderSlotOf('12:30')).toBe('midday');
    expect(reminderSlotOf(null)).toBe('evening');
    expect(reminderSlotOf('06:00')).toBe('evening');
  });
});
