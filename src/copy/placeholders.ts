/** `{name}` placeholders and theme selection for Copy_Table entries (5.2, 5.3, 5.4, 5.8, 5.9). Pure. */
import type { ThemeName } from '@/theme/types';

import type { CopyEntry } from './define';

export type CopyValue = string | number;
export type CopyValues = Readonly<Record<string, CopyValue>>;

const PLACEHOLDER = /\{(\w+)\}/g;

/** The distinct placeholder names written in `s`, in the order they first appear. */
export function placeholders(s: string): string[] {
  const names: string[] = [];
  for (const match of s.matchAll(PLACEHOLDER)) {
    const name = match[1];
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * Replaces every `{name}` in `s` that has a value in `values`. Replacement is one pass over `s`,
 * so a value that itself contains `{...}` is written as it is.
 */
export function fillPlaceholders(s: string, values: CopyValues = {}): string {
  return s.replace(PLACEHOLDER, (whole: string, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole
  );
}

/** The wording the theme shows: spooky when the theme is spooky and the entry has one, else day. */
export function wordingFor(entry: CopyEntry, theme: ThemeName): string {
  return theme === 'spooky' && entry.spooky !== undefined ? entry.spooky : entry.day;
}

/** The theme's wording of `entry` with its placeholders filled. */
export function lookupEntry(entry: CopyEntry, theme: ThemeName, values?: CopyValues): string {
  return fillPlaceholders(wordingFor(entry, theme), values);
}
