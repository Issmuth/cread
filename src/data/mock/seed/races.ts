/**
 * Seed_Data: races and the race result.
 *
 * Sources:
 * - The running Crime and Punishment race: design/index.html lines 849-873 (#race: "4 readers ·
 *   ends Sunday", the standings p. 158 5/5, p. 112 4/4, p. 70 2/3 held, p. 30 1/1, and the Track's
 *   checkpoint markers at 28 %, 50 % and 75 % of 430 pages, the first being Irisftw's at page 120).
 * - The finished Time Machine race and its result: design/index.html lines 929-957 (#raceend:
 *   "ended 2 April", finish dates 31 Mar and 1 Apr, p. 88 3/5 held, p. 40 2/2, 9 days, +120 XP,
 *   5 of 5, 2 questions set, the First race seal pressed on 31 March).
 * - Irisftw's invitation to race Pride and Prejudice ("4 weeks, even start"): line 415 (#inbox).
 */
import type { Race, RaceReader, RaceResult, ReaderSummary } from '@/domain';
import { addDays } from '@/engines/calendarDay';
import type { ReaderRecord } from '../graph';
import { RACE_CRIME, RACE_PRIDE_INVITE, RACE_TIME_MACHINE } from './ids';
import { R, summary, USER_ID } from './readers';
import { badge, SEAL } from './seals';
import type { SeedTime } from './seedTime';

const standing = (
  reader: ReaderSummary,
  page: number,
  passed: number,
  met: number,
  extra: Partial<RaceReader> = {}
): RaceReader => ({ reader, furthestPage: page, racePosition: page, checkpointsPassed: passed, checkpointsMet: met, ...extra });

/**
 * The Checkpoint pages each friend has passed in Crime and Punishment, where they are not all of them
 * (UI review): PixelPioneer is held at the one on page 60; Marlow_reads has passed the one on page 20.
 */
export const FRIEND_PASSED: Readonly<Record<string, readonly number[]>> = {
  [R.pixel]: [20, 40],
  [R.marlow]: [20],
};

export function seedRaces(time: SeedTime, readers: readonly ReaderRecord[]): Race[] {
  const who = (id: string) => summary(readers, id);
  const endsOn = time.next(0);
  return [
    {
      id: RACE_CRIME,
      bookId: 'crime',
      startedBy: USER_ID,
      length: 'twoWeeks',
      rules: { evenStart: true, ghostPace: true },
      state: 'running',
      // Ends on the coming Sunday (18 April at the Demo_Date), two weeks after it started.
      startedOn: addDays(endsOn, -14),
      endsOn,
      readers: [
        standing(who(R.iris), 158, 5, 5),
        standing(who(USER_ID), 112, 4, 4),
        standing(who(R.pixel), 70, 2, 3, { heldAt: 70 }),
        standing(who(R.marlow), 30, 1, 1),
      ],
      invited: [],
      markers: [{ page: 120, setBy: R.iris }, { page: 215 }, { page: 323 }],
    },
    {
      id: RACE_TIME_MACHINE,
      bookId: 'timemachine',
      startedBy: USER_ID,
      length: 'twoWeeks',
      rules: { evenStart: true, ghostPace: true },
      state: 'finished',
      // Started 9 days before the User's last page (31 March), ended 2 April.
      startedOn: time.shift('2027-03-22'),
      endsOn: time.shift('2027-04-02'),
      endedOn: time.shift('2027-04-02'),
      readers: [
        standing(who(USER_ID), 104, 5, 5, { finishedOn: time.shift('2027-03-31') }),
        standing(who(R.iris), 104, 5, 5, { finishedOn: time.shift('2027-04-01') }),
        standing(who(R.pixel), 88, 3, 5, { heldAt: 88 }),
        standing(who(R.marlow), 40, 2, 2),
      ],
      invited: [],
      markers: [],
    },
    {
      id: RACE_PRIDE_INVITE,
      bookId: 'pride',
      startedBy: R.iris,
      length: 'fourWeeks',
      rules: { evenStart: true, ghostPace: false },
      state: 'waiting',
      readers: [standing(who(R.iris), 0, 0, 0)],
      invited: [who(USER_ID)],
      markers: [],
    },
  ];
}

export function seedRaceResults(): RaceResult[] {
  return [
    {
      raceId: RACE_TIME_MACHINE,
      place: 1,
      daysFirstToLast: 9,
      xpEarned: 120,
      checkpointsPassed: 5,
      questionsSet: 2,
      seal: badge(SEAL.firstRace, 'sword', 'gold'),
    },
  ];
}
