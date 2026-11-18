import { copyFor } from '@/copy';
import { monthCalendar } from '@/engines/progressViews';

import { calendarLabel } from './calendarLabel';

const t = copyFor('day');
const april = (...days: number[]) => days.map((d) => `2027-04-${String(d).padStart(2, '0')}`);

describe('calendarLabel (28.17)', () => {
  it('reads as the Prototype calendar label at the Demo_Date', () => {
    const cal = monthCalendar('2027-04-13', april(1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12), april(7));
    expect(calendarLabel(t, cal)).toBe(
      'April: read on every day from the 1st to the 12th except the 7th, which used a freeze. Today is the 13th.',
    );
  });

  it('names single days, several runs and several frozen days', () => {
    const cal = monthCalendar('2027-04-13', april(1, 2, 5, 9), april(3, 10));
    expect(calendarLabel(t, cal)).toBe(
      'April: read on every day from the 1st to the 3rd, the 5th and every day from the 9th to the 10th except the 3rd and the 10th, which used freezes. Today is the 13th.',
    );
  });

  it('says when nothing was read', () => {
    expect(calendarLabel(t, monthCalendar('2027-04-01', [], []))).toBe('April: nothing read yet. Today is the 1st.');
  });
});
