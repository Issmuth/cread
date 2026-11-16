/**
 * Versioned envelopes for the Local_Store (78.2 to 78.4). Every persisted store is saved as the
 * JSON text of `{ version, state }`. Loading migrates older versions step by step and checks the
 * result; anything that cannot be read, parsed, migrated or checked is reported as invalid so the
 * store starts from its defaults. Pure: no React, React Native or storage import.
 */

/** Upgrades a store's state from the version it is keyed by to the next version. */
export type MigrationStep = (state: unknown) => unknown;

export interface StoreSchema<T extends object> {
  /** The storage key. */
  readonly key: string;
  /** The current schema version, a positive integer. */
  readonly version: number;
  readonly defaults: T;
  /** `migrations[v]` turns a version `v` state into a version `v + 1` state. */
  readonly migrations: Readonly<Record<number, MigrationStep>>;
  /** Whether a value is a valid current-version state. */
  readonly isValid: (state: unknown) => state is T;
  /** Brings a state written through `update` into range (for example the aids text size). */
  readonly normalize?: (state: T) => T;
}

export interface Envelope {
  readonly version: number;
  readonly state: unknown;
}

export type DecodeResult<T> =
  | { readonly ok: true; readonly state: T; readonly fromVersion: number }
  | { readonly ok: false; readonly error: Error };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Copies exactly the schema's fields from `source`, dropping anything else (store actions too). */
export function pickFields<T extends object>(schema: StoreSchema<T>, source: T): T {
  const out = {} as T;
  for (const field of Object.keys(schema.defaults) as (keyof T)[]) {
    out[field] = source[field];
  }
  return out;
}

export function encodeEnvelope<T extends object>(schema: StoreSchema<T>, state: T): string {
  const envelope: Envelope = { version: schema.version, state: pickFields(schema, state) };
  return JSON.stringify(envelope);
}

export function decodeEnvelope<T extends object>(schema: StoreSchema<T>, raw: string): DecodeResult<T> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    return { ok: false, error: new Error(`"${schema.key}" is not valid JSON`, { cause }) };
  }
  if (!isRecord(parsed) || !('state' in parsed)) {
    return { ok: false, error: new Error(`"${schema.key}" has no { version, state } envelope`) };
  }
  const fromVersion = parsed.version;
  if (typeof fromVersion !== 'number' || !Number.isInteger(fromVersion) || fromVersion < 1) {
    return { ok: false, error: new Error(`"${schema.key}" has an unreadable version`) };
  }
  if (fromVersion > schema.version) {
    return {
      ok: false,
      error: new Error(`"${schema.key}" is version ${fromVersion}, newer than ${schema.version}`),
    };
  }
  let state: unknown = parsed.state;
  for (let v = fromVersion; v < schema.version; v++) {
    const step = schema.migrations[v];
    if (!step) {
      return { ok: false, error: new Error(`"${schema.key}" has no migration from version ${v}`) };
    }
    try {
      state = step(state);
    } catch (cause) {
      return { ok: false, error: new Error(`"${schema.key}" failed to migrate from version ${v}`, { cause }) };
    }
  }
  if (!schema.isValid(state)) {
    return { ok: false, error: new Error(`"${schema.key}" holds an invalid version ${schema.version} state`) };
  }
  return { ok: true, state: pickFields(schema, state), fromVersion };
}
