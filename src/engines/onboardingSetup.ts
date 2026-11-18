/**
 * The rules of the onboarding setup steps (Requirements 22 to 26) that need no screen: the reader
 * name checks, the reader card's lines, the goal hint, the comfort presets and the reminder times.
 *
 * Pure: no React or React Native import.
 */
import type { NameCheckResult } from '@/domain/account';
import type { ISODate } from '@/domain/time';
import type { AidsState } from '@/state/aids';
import type { DailyGoal, ReadingComfort } from '@/state/onboarding';

// ---------- reader name (22.1 to 22.5, 22.14, 26.8) ----------

/** `<input id="nameIn" maxlength="18">` (index.html:103). */
export const MAX_NAME_LENGTH = 18;
/** "At least 3 letters." below this many characters (app.js:260). */
export const MIN_NAME_LENGTH = 3;

/** The reader name with leading and trailing spaces removed (`nameIn.value.trim()`). */
export function trimmedName(text: string): string {
  return text.trim();
}

/** Characters of a name, counting each code point once. */
export function nameLength(trimmed: string): number {
  return Array.from(trimmed).length;
}

/** What the name hint says, and whether the save button is enabled (only `free`). */
export type NameStatus = 'short' | 'checking' | 'free' | 'taken' | 'failed';

/** The Name_Check of the current Trimmed_Name as the Query_Layer holds it. */
export type NameCheck =
  | { readonly kind: 'pending' }
  | { readonly kind: 'answered'; readonly result: NameCheckResult }
  | { readonly kind: 'failed' };

/**
 * The name hint's state for `trimmed` (22.3 to 22.5, 22.14). `rejected` holds the names the
 * Repository_Layer refused with `conflict` on a save, which count as taken whatever the Name_Check
 * said (22.4).
 */
export function nameStatus(trimmed: string, check: NameCheck, rejected: ReadonlySet<string>): NameStatus {
  if (nameLength(trimmed) < MIN_NAME_LENGTH) return 'short';
  if (rejected.has(trimmed.toLowerCase())) return 'taken';
  switch (check.kind) {
    case 'pending':
      return 'checking';
    case 'failed':
      return 'failed';
    case 'answered':
      return check.result.free ? 'free' : 'taken';
  }
}

// ---------- the reader card (22.1) ----------

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "004217": six digits with leading zeros. */
export function readerNumber(n: number): string {
  return String(n).padStart(6, '0');
}

/** "March 2027" for '2027-03-30'. */
export function monthYear(iso: ISODate): string {
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

/** "30 Mar 2027" for '2027-03-30', "9 Apr 2027" for '2027-04-09': no leading zero on the day. */
export function admittedDate(iso: ISODate): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1].slice(0, 3)} ${iso.slice(0, 4)}`;
}

// ---------- daily goal (23.1 to 23.4) ----------

/** The pages of the "300-page classic" of the goal hint (index.html:128-133). */
export const CLASSIC_PAGES = 300;

/** Days a 300-page classic takes at `pages` a day, rounded up: 60, 30, 15 and 8 (23.3). */
export function classicDays(pages: DailyGoal): number {
  return Math.ceil(CLASSIC_PAGES / pages);
}

// ---------- reading comfort (23.6 to 23.8) ----------

/** The reading aids each comfort sets; the text size and the paper stay as they are. */
export type ComfortAids = Pick<AidsState, 'typeface' | 'spacing' | 'lineFocus' | 'readAloud'>;

export const COMFORT_AIDS: Readonly<Record<ReadingComfort, ComfortAids>> = {
  classic: { typeface: 'literata', spacing: 'normal', lineFocus: false, readAloud: false },
  open: { typeface: 'atkinson', spacing: 'wide', lineFocus: false, readAloud: false },
  guided: { typeface: 'lexend', spacing: 'wide', lineFocus: true, readAloud: true },
};

// ---------- reminder (24.4 to 24.7, 26.1) ----------

export type ReminderSlot = 'morning' | 'midday' | 'evening';
export const REMINDER_SLOTS: readonly ReminderSlot[] = ['morning', 'midday', 'evening'];

/** The 24-hour time printed on each option (index.html:199-201). */
export const REMINDER_TIMES: Readonly<Record<ReminderSlot, string>> = {
  morning: '07:30',
  midday: '12:30',
  evening: '21:00',
};

/** Selected while no reminder is saved, or the saved reminder is off (24.4, 26.1). */
export const DEFAULT_REMINDER_SLOT: ReminderSlot = 'evening';

/** The option of a saved reminder time; Evening for none or a time no option prints. */
export function reminderSlotOf(time: string | null): ReminderSlot {
  return REMINDER_SLOTS.find((slot) => REMINDER_TIMES[slot] === time) ?? DEFAULT_REMINDER_SLOT;
}
