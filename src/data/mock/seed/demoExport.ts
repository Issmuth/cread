/**
 * The Seed_Data graph as data for the backend's Demo_Seed (backend Requirement 35.1, task 17.1): the same
 * world the Mock_Backend starts from, at the Demo_Date, so the Contract_Suite reads the same answers from
 * both. The catalogue tables travel in the catalogue export; this holds the rest.
 * `scripts/generated/demo-seed.json` holds it; `npm run demo:export` rewrites it and the test fails while
 * it is stale. Build it on a machine that keeps Addis Ababa's time (the test skips the check elsewhere).
 */
import { createPinnedClock } from '../clock';
import type { MockGraph } from '../graph';

import { buildSeedGraph } from './index';

/** 09:41 on Tuesday 13 April 2027 in Addis Ababa (UTC+3), the Demo_Date. */
export const DEMO_INSTANT = Date.UTC(2027, 3, 13, 6, 41);
export const DEMO_ZONE = 'Africa/Addis_Ababa';

export type DemoExport = Omit<MockGraph, 'books' | 'catalogue' | 'firstBooks' | 'drawers' | 'dictionary'> & {
  demoInstant: number;
  zone: string;
};

/** The graph at the Demo_Date; the Seed_Data reads local days in the process's zone, which should be `DEMO_ZONE`. */
export function demoExport(): DemoExport {
  const graph = buildSeedGraph(createPinnedClock(DEMO_INSTANT));
  const { books: _books, catalogue: _catalogue, firstBooks: _firstBooks, drawers: _drawers, dictionary: _dictionary, ...rest } = graph;
  return { ...rest, demoInstant: DEMO_INSTANT, zone: DEMO_ZONE };
}
