import type { Instant } from '@/domain/time';

/** An English ordinal for a positive whole number: 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st (27.1). */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return n + 'th';
  switch (n % 10) {
    case 1:
      return n + 'st';
    case 2:
      return n + 'nd';
    case 3:
      return n + 'rd';
    default:
      return n + 'th';
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Whole calendar days from the local date of `from` to the local date of `to`. */
function calendarDaysBetween(from: Instant, to: Instant): number {
  const a = new Date(from);
  const b = new Date(to);
  const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((dayB - dayA) / DAY);
}

/**
 * The Relative_Time of an Inbox_Item created at `created`, seen at `now` on the Mock_Clock (30.1):
 * "{n} min ago" under 60 minutes (at least 1), "{n} h ago" under 24 hours, "Yesterday" from 24 hours
 * on when created on the previous local calendar day, and "{d} days ago" otherwise.
 */
export function relativeTime(created: Instant, now: Instant): string {
  const age = now - created;
  if (age < HOUR) return Math.max(1, Math.floor(age / MINUTE)) + ' min ago';
  const days = calendarDaysBetween(created, now);
  // A 25-hour day at a clock change can put 24 h inside one calendar day; it keeps the hour form.
  if (age < DAY || days < 1) return Math.floor(age / HOUR) + ' h ago';
  if (days === 1) return 'Yesterday';
  return days + ' days ago';
}

const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

/**
 * The Valid_Email_Address predicate (21.12, 21.13). Leading and trailing whitespace is trimmed; the
 * rest must have at most 254 characters, no whitespace and exactly one "@", 1 to 64 characters before
 * it, and after it two or more dot-separated labels of 1 to 63 letters, digits or hyphens that neither
 * start nor end with a hyphen.
 */
export function isValidEmail(text: string): boolean {
  const email = text.trim();
  if (Array.from(email).length > 254 || /\s/.test(email)) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  const localLength = Array.from(local).length;
  if (localLength < 1 || localLength > 64) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every((label) => DOMAIN_LABEL.test(label));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A borrow-card Stamp date, "02 Mar 2026" for '2026-03-02' (design/index.html line 537). */
export function stampDate(iso: string): string {
  return iso.slice(8, 10) + ' ' + MONTHS[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);
}

/** The Shelf_Screen orders, as `SORTS` in `app.js`. */
export type ShelfSort = 'recent' | 'author' | 'title';

/** What a Brass_Plate needs of a shelved book: title, author surname and finish month ('YYYY-MM…'). */
export interface PlateBook {
  t: string;
  a: string;
  d: string;
}

/** A title without a leading "The ", as `bare()` in `app.js`. */
export const bareTitle = (t: string): string => t.replace(/^The /, '');

/**
 * The Brass_Plate range of one plank (32.7), as `plate()` in `app.js`. `books` are the plank's books in
 * shelf order (newest first for 'recent').
 */
export function shelfPlateRange(books: readonly PlateBook[], by: ShelfSort): string {
  if (books.length === 0) return '';
  const a = books[0];
  const z = books[books.length - 1];
  if (by === 'recent') {
    const m = (d: string) => MONTHS[+d.slice(5, 7) - 1];
    const y = (d: string) => d.slice(0, 4);
    if (a.d.slice(0, 7) === z.d.slice(0, 7)) return m(a.d) + ' ' + y(a.d);
    if (y(a.d) === y(z.d)) return m(z.d) + ' – ' + m(a.d) + ' ' + y(a.d);
    return m(z.d) + ' ' + y(z.d) + ' – ' + m(a.d) + ' ' + y(a.d);
  }
  const key = (b: PlateBook) => (by === 'author' ? b.a.slice(0, 3).toUpperCase() : bareTitle(b.t).charAt(0));
  return key(a) === key(z) ? key(a) : key(a) + ' – ' + key(z);
}
