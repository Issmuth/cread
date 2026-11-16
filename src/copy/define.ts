/**
 * Copy_Table entry types and the helpers that build the table (Requirement 5).
 *
 * Pure TypeScript with no React Native import. Each file under `entries/` calls `defineCopy`, which
 * keeps the literal wordings in the type and rejects, at compile time, an entry whose spooky
 * wording names other `{placeholders}` than its day wording (5.4). `mergeCopy` joins the entry
 * files into one table and rejects a key that two files define.
 */

/** One Copy_Table entry: the day wording and, where the night theme words it differently, the spooky one. */
export interface CopyEntry {
  readonly day: string;
  readonly spooky?: string;
}

export type CopyTable = Readonly<Record<string, CopyEntry>>;

/** The names of the `{name}` placeholders written in `S`, as a union (`never` when there are none). */
export type PlaceholderNames<S extends string> = S extends `${string}{${infer Name}}${infer Rest}`
  ? Name | PlaceholderNames<Rest>
  : never;

type SameUnion<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** What a spooky wording is checked against when its placeholders differ from the day wording's. */
export type PlaceholderMismatch = 'The spooky wording must name the same {placeholders} as the day wording';

type CheckedEntry<E> = E extends { readonly day: infer D extends string; readonly spooky: infer S extends string }
  ? SameUnion<PlaceholderNames<D>, PlaceholderNames<S>> extends true
    ? E
    : { readonly day: D; readonly spooky: PlaceholderMismatch }
  : E;

type CheckedCopy<T> = { readonly [K in keyof T]: CheckedEntry<T[K]> };

/** Declares one entry file. The `const` type parameter keeps every wording as a literal type. */
export function defineCopy<const T extends CopyTable>(entries: T & CheckedCopy<T>): T {
  return entries;
}

type UnionToIntersection<U> = (U extends unknown ? (u: U) => void : never) extends (i: infer I) => void
  ? I
  : never;

/** Keys that more than one module defines. */
type SharedKeys<M> = {
  [Name in keyof M]: keyof M[Name] & { [Other in Exclude<keyof M, Name>]: keyof M[Other] }[Exclude<keyof M, Name>];
}[keyof M];

type DistinctKeys<M> = [SharedKeys<M>] extends [never] ? unknown : { readonly duplicateCopyKeys: SharedKeys<M> };

/** The single table that holds every entry of every module. */
export type MergedCopy<M extends Readonly<Record<string, CopyTable>>> = UnionToIntersection<M[keyof M]>;

/**
 * Joins the named entry modules into one table. A key defined in two modules is a type error and,
 * should one slip through, throws when the table is built, so no wording silently replaces another.
 */
export function mergeCopy<const M extends Readonly<Record<string, CopyTable>>>(
  modules: M & DistinctKeys<M>
): MergedCopy<M> {
  const merged: Record<string, CopyEntry> = {};
  const owner: Record<string, string> = {};
  for (const [moduleName, table] of Object.entries(modules as Readonly<Record<string, CopyTable>>)) {
    for (const [key, entry] of Object.entries(table)) {
      const first = owner[key];
      if (first !== undefined) {
        throw new Error(`Copy key "${key}" is defined in both "${first}" and "${moduleName}"`);
      }
      owner[key] = moduleName;
      merged[key] = entry;
    }
  }
  return merged as MergedCopy<M>;
}
