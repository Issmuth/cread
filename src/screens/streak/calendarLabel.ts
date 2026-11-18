/**
 * The calendar's screen-reader label (index.html:338, Requirement 28.17), built like the Prototype's:
 * "April: read on every day from the 1st to the 12th except the 7th, which used a freeze. Today is
 * the 13th." Runs of read days (lit or frozen) are named, then the frozen days among them.
 */
import type { CopyLookup } from '@/copy';
import { ordinal } from '@/engines/format';
import type { CalendarRun, MonthCalendar } from '@/engines/progressViews';

/** "a", "a and b", "a, b and c". */
function list(t: CopyLookup, items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return t('streak.calAnd', { a: items.slice(0, -1).join(', '), b: items[items.length - 1] });
}

function run(t: CopyLookup, r: CalendarRun): string {
  return r.from === r.to
    ? t('streak.calDay', { day: ordinal(r.from) })
    : t('streak.calRun', { from: ordinal(r.from), to: ordinal(r.to) });
}

export function calendarLabel(t: CopyLookup, cal: MonthCalendar): string {
  let read: string;
  if (cal.runs.length === 0) read = t('streak.calNothing');
  else {
    read = t('streak.calReadOn', { runs: list(t, cal.runs.map((r) => run(t, r))) });
    if (cal.frozenDays.length > 0) {
      const days = list(t, cal.frozenDays.map((d) => t('streak.calDay', { day: ordinal(d) })));
      read = cal.frozenDays.length === 1 ? t('streak.calExceptOne', { read, days }) : t('streak.calExceptMany', { read, days });
    }
  }
  return t('streak.calLabel', { month: cal.month, read, today: ordinal(cal.todayDay) });
}
