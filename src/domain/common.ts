/** A colour written '#rrggbb' in lower case (15.10). */
export type Hex = string;

/** A 24-hour local clock time written 'HH:MM' (24.4). */
export type ClockTime = string;

/** A day of the week: 0 is Sunday to 6 Saturday, as `Date.prototype.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** An icon of the Icon_Set by its symbol id without the `i-` prefix, e.g. 'fire-simple' (7.7). */
export type IconRef = string;

/** Which Content_Variant a list belongs to: the day one or the `.only-night` one (5.6, 5.7). */
export type ContentVariant = 'day' | 'night';

/** Kudos on a Feed_Item or a margin note: the count and whether the User has given one (27.7, 50.4). */
export interface Kudos {
  count: number;
  given: boolean;
}
