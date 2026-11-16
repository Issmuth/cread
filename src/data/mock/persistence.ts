/**
 * The Mock_Backend's data graph (76.5): kept in memory, saved through the KeyValueStore
 * (`expo-sqlite/kv-store` in the app) after each change, and loaded on launch.
 *
 * The graph is saved in the same versioned `{ version, state }` envelope as the Local_Store, so
 * an older graph migrates on load. A graph that is missing or cannot be read, parsed, migrated or
 * checked is replaced by a fresh seed, with the error logged. Writes run one at a time in the
 * order of the changes, so the stored graph is always the latest one.
 */
import type { KeyValueStore } from '@/data/keyValueStore';
import type { Envelope, MigrationStep } from '@/state/envelope';

export interface GraphSchema<G extends object> {
  /** The storage key. */
  readonly key: string;
  /** The current schema version, a positive integer. */
  readonly version: number;
  /** `migrations[v]` turns a version `v` graph into a version `v + 1` graph. */
  readonly migrations: Readonly<Record<number, MigrationStep>>;
  /** Whether a value is a valid current-version graph. */
  readonly isValid: (value: unknown) => value is G;
}

export type GraphErrorLogger = (message: string, error: unknown) => void;

export const logGraphError: GraphErrorLogger = (message, error) => {
  console.error(`[Mock_Backend] ${message}`, error);
};

export interface GraphStoreOptions<G extends object> {
  readonly kv: KeyValueStore;
  /** Builds the seed graph, used when nothing valid is stored (77.1). */
  readonly seed: () => G;
  readonly log?: GraphErrorLogger;
}

export interface GraphStore<G extends object> {
  /** The current in-memory graph. */
  get(): G;
  /**
   * Applies `change` to the current graph and resolves once the new graph is saved. Returning the
   * same graph object is no change and saves nothing. A failed save is logged; memory keeps the change.
   */
  update(change: (graph: G) => G): Promise<G>;
  /** Resolves when every save started so far has finished. */
  flush(): Promise<void>;
}

export function encodeGraph<G extends object>(schema: GraphSchema<G>, graph: G): string {
  const envelope: Envelope = { version: schema.version, state: graph };
  return JSON.stringify(envelope);
}

export type GraphDecodeResult<G> =
  | { readonly ok: true; readonly graph: G; readonly fromVersion: number }
  | { readonly ok: false; readonly error: Error };

/** Parses a saved graph and migrates it to the current version. Unlike a store, keeps every field. */
export function decodeGraph<G extends object>(schema: GraphSchema<G>, raw: string): GraphDecodeResult<G> {
  const fail = (message: string, cause?: unknown): GraphDecodeResult<G> => ({
    ok: false,
    error: new Error(`"${schema.key}" ${message}`, cause === undefined ? undefined : { cause }),
  });
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    return fail('is not valid JSON', cause);
  }
  if (typeof parsed !== 'object' || parsed === null || !('state' in parsed) || !('version' in parsed)) {
    return fail('has no { version, state } envelope');
  }
  const fromVersion = parsed.version;
  if (typeof fromVersion !== 'number' || !Number.isInteger(fromVersion) || fromVersion < 1) {
    return fail('has an unreadable version');
  }
  if (fromVersion > schema.version) return fail(`is version ${fromVersion}, newer than ${schema.version}`);
  let state: unknown = parsed.state;
  for (let v = fromVersion; v < schema.version; v++) {
    const step = schema.migrations[v];
    if (!step) return fail(`has no migration from version ${v}`);
    try {
      state = step(state);
    } catch (cause) {
      return fail(`failed to migrate from version ${v}`, cause);
    }
  }
  if (!schema.isValid(state)) return fail(`holds an invalid version ${schema.version} graph`);
  return { ok: true, graph: state, fromVersion };
}

/** Loads the stored graph, or seeds and saves a new one, and returns the in-memory store. */
export async function loadGraphStore<G extends object>(
  schema: GraphSchema<G>,
  { kv, seed, log = logGraphError }: GraphStoreOptions<G>
): Promise<GraphStore<G>> {
  let graph: G | null = null;
  let mustSave = true;
  try {
    const raw = await kv.getItem(schema.key);
    if (raw !== null) {
      const result = decodeGraph(schema, raw);
      if (result.ok) {
        graph = result.graph;
        mustSave = result.fromVersion !== schema.version;
      } else {
        log(`could not load "${schema.key}", starting from the seed`, result.error);
      }
    }
  } catch (error) {
    log(`could not read "${schema.key}", starting from the seed`, error);
  }
  let current: G = graph ?? seed();
  let pending: Promise<void> = Promise.resolve();

  const save = (next: G): Promise<void> => {
    // Encode now, so the saved text is this graph even if later changes land before the write.
    const text = encodeGraph(schema, next);
    pending = pending.then(async () => {
      try {
        await kv.setItem(schema.key, text);
      } catch (error) {
        log(`could not save "${schema.key}"`, error);
      }
    });
    return pending;
  };

  if (mustSave) await save(current);

  return {
    get: () => current,
    update: async (change) => {
      const next = change(current);
      if (next === current) return current;
      current = next;
      await save(next);
      return next;
    },
    flush: () => pending,
  };
}
