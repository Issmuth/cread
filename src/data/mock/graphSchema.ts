/**
 * The `GraphSchema` of the Mock_Backend's data graph (76.5): its storage key, version and check.
 *
 * `isValid` checks the shape of every top-level table, which is what a stored graph from another
 * version or a damaged write gets wrong; a graph that fails it is replaced by a fresh seed
 * (`loadGraphStore`). The table of kinds is typed over `keyof MockGraph`, so adding a table to the
 * graph without listing it here fails the typecheck.
 */
import { MOCK_GRAPH_VERSION, type MockGraph } from './graph';
import { catalogue, CATALOGUE_KEYS, coverOf, spineOf, type CatalogueKey } from './seed/books';
import type { GraphSchema } from './persistence';

export const MOCK_GRAPH_KEY = 'cread.mockBackend.graph';

type Kind = 'array' | 'object' | 'string' | 'stringOrNull' | 'optionalString';

const KINDS: Readonly<Record<keyof MockGraph, Kind>> = {
  account: 'object',
  deviceAccounts: 'array',
  signedInEmail: 'stringOrNull',
  unconfirmedEmail: 'optionalString',
  userId: 'string',
  readers: 'array',
  takenNames: 'array',
  blocked: 'array',
  books: 'array',
  catalogue: 'array',
  firstBooks: 'object',
  drawers: 'object',
  borrowHistory: 'object',
  library: 'object',
  reading: 'array',
  readerReading: 'object',
  pageLog: 'array',
  activeMinutes: 'array',
  borrowedOn: 'object',
  xpLog: 'array',
  hunt: 'object',
  streak: 'object',
  readerDays: 'object',
  friendships: 'array',
  friendRows: 'array',
  friendProfiles: 'array',
  friendRequests: 'array',
  suggestions: 'array',
  inbox: 'array',
  feed: 'array',
  races: 'array',
  raceResults: 'array',
  league: 'object',
  clubs: 'object',
  readAlongs: 'array',
  notes: 'array',
  noteDrafts: 'object',
  checkpoints: 'object',
  dictionary: 'array',
  savedWords: 'array',
  exchange: 'object',
  chat: 'object',
  places: 'object',
  seals: 'array',
  settings: 'object',
  quests: 'object',
  totals: 'object',
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function hasKind(value: unknown, kind: Kind): boolean {
  switch (kind) {
    case 'array':
      return Array.isArray(value);
    case 'object':
      return isObject(value);
    case 'string':
      return typeof value === 'string';
    case 'stringOrNull':
      return value === null || typeof value === 'string';
    case 'optionalString':
      return value === undefined || typeof value === 'string';
  }
}

/** Whether `value` has every table of a current-version graph, each of the right kind. */
export function isMockGraph(value: unknown): value is MockGraph {
  if (!isObject(value)) return false;
  for (const [key, kind] of Object.entries(KINDS) as [keyof MockGraph, Kind][]) {
    if (!hasKind(value[key], kind)) return false;
  }
  const { library, streak, checkpoints, hunt, chat } = value as unknown as MockGraph;
  return (
    Array.isArray(chat.pending) &&
    Array.isArray(library.reading) &&
    Array.isArray(library.finished) &&
    isObject(library.upNext) &&
    Array.isArray(streak.lit) &&
    Array.isArray(streak.frozen) &&
    Array.isArray(checkpoints.all) &&
    Array.isArray(checkpoints.answered) &&
    Array.isArray(hunt.lines)
  );
}

/**
 * The catalogue as Seed_Data now builds it, and paper copies of catalogue books with their Spines.
 * The catalogue is reference data no write changes, so the Mock_Backend refreshes it on every load,
 * as a backend serves its latest; a stored copy never shows art older than the build.
 */
export function refreshCatalogue(old: unknown): MockGraph {
  const g = old as MockGraph;
  const keys = new Set<string>(CATALOGUE_KEYS);
  return {
    ...g,
    catalogue: catalogue(),
    exchange: {
      ...g.exchange,
      paperBooks: g.exchange.paperBooks.map((b) =>
        b.catalogueId !== undefined && keys.has(b.catalogueId)
          ? { ...b, spine: spineOf(b.catalogueId as CatalogueKey), cover: coverOf(b.catalogueId as CatalogueKey) }
          : b
      ),
    },
  };
}

export const mockGraphSchema: GraphSchema<MockGraph> = {
  key: MOCK_GRAPH_KEY,
  version: MOCK_GRAPH_VERSION,
  migrations: {
    // 1 → 2 (UI review, 27 Nov 2026): the catalogue gains the books of the user's photographs and
    // every Spine its picture and a width from its pages.
    1: refreshCatalogue,
    // 2 → 3: a spine-less book's Spine shows a window of its cover (`CoverStrip`).
    2: refreshCatalogue,
  },
  isValid: isMockGraph,
};
