/** Typed lookup into the Copy_Table (5.2, 5.3, 5.8, 5.9). Pure: no React Native import. */
import type { ThemeName } from '@/theme/types';

import type { PlaceholderNames } from './define';
import { COPY } from './entries';
import { lookupEntry, type CopyValue } from './placeholders';

export type Copy = typeof COPY;
export type CopyKey = keyof Copy & string;

/** The placeholder names of an entry (its day and spooky wordings share them, 5.4). */
export type CopyPlaceholders<K extends CopyKey> = PlaceholderNames<Copy[K]['day']>;

/** A value for each placeholder of the entry. */
export type CopyParams<K extends CopyKey> = { readonly [N in CopyPlaceholders<K>]: CopyValue };

/** No argument for an entry without placeholders, a value for every placeholder otherwise. */
export type CopyArgs<K extends CopyKey> = [CopyPlaceholders<K>] extends [never] ? [] : [params: CopyParams<K>];

/** The theme's wording of `key`, with every placeholder replaced by its value. */
export function lookup<K extends CopyKey>(key: K, theme: ThemeName, ...args: CopyArgs<K>): string {
  const entry = COPY[key];
  if (entry === undefined) throw new Error(`Unknown copy key "${key}"`);
  return lookupEntry(entry, theme, args[0]);
}

/** A lookup with the theme already chosen, as `useCopy()` returns it. */
export type CopyLookup = <K extends CopyKey>(key: K, ...args: CopyArgs<K>) => string;

export function copyFor(theme: ThemeName): CopyLookup {
  return (key, ...args) => lookup(key, theme, ...args);
}
