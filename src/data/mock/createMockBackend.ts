/**
 * Builds the Mock_Backend (76): loads the data graph (or seeds it, 77.1), builds one mock
 * implementation of every Repository_Layer interface on it and wraps each with the latency and
 * failure share (76.1, 76.2). Only the registry (`src/data/registry.ts`) and tests call this.
 */
import type { KeyValueStore } from '@/data/keyValueStore';
import type { Rng } from '@/engines/rng';

import type { Repositories } from '../repositories';
import { RepoError } from '../repositories/errors';
import { createMockClock, type MockClock } from './clock';
import type { MockContext } from './context';
import type { MockGraph } from './graph';
import { mockGraphSchema } from './graphSchema';
import { createLatency, defaultLatencyConfig, type LatencyConfig } from './latency';
import { loadGraphStore, type GraphErrorLogger, type GraphStore } from './persistence';
import { createAuthRepo } from './repos/auth';
import { createCatalogueRepo } from './repos/catalogue';
import { createChatRepo } from './repos/chat';
import { createCheckpointRepo } from './repos/checkpoint';
import { createClubRepo } from './repos/club';
import { createExchangeRepo } from './repos/exchange';
import { createFeedRepo } from './repos/feed';
import { createFriendRepo } from './repos/friend';
import { createInboxRepo } from './repos/inbox';
import { createLeagueRepo } from './repos/league';
import { createNoteRepo } from './repos/note';
import { createPlaceRepo } from './repos/place';
import { createProfileRepo } from './repos/profile';
import { createQuestRepo } from './repos/quest';
import { createRaceRepo } from './repos/race';
import { createReadingRepo } from './repos/reading';
import { createSealRepo } from './repos/seal';
import { createSettingsRepo } from './repos/settings';
import { createShelfRepo } from './repos/shelf';
import { createStreakRepo } from './repos/streak';
import { createSwapRepo } from './repos/swap';
import { createWordRepo } from './repos/word';
import { buildSeedGraph } from './seed';

/** The daily goal Seed_Data prints ("8/20", design/index.html line 261) when no Local_Store is given. */
export const SEED_DAILY_GOAL = 20;

export interface MockBackendOptions {
  readonly kv: KeyValueStore;
  /** Defaults to pinned in development and live in production (76.4). */
  readonly clock?: MockClock;
  /** Defaults to 0 ms in the Test_Suite and 150 to 400 ms otherwise (76.1). */
  readonly latency?: LatencyConfig;
  /** Numbers in [0, 1) for latency, failures and new ids. */
  readonly rng?: Rng;
  /** The daily goal from the Local_Store (23.4). */
  readonly dailyGoal?: () => number;
  /** Waits between calls; tests may pass their own. */
  readonly sleep?: (ms: number) => Promise<void>;
  readonly log?: GraphErrorLogger;
}

export interface MockBackend {
  readonly repositories: Repositories;
  readonly store: GraphStore<MockGraph>;
  readonly clock: MockClock;
}

export async function createMockBackend(options: MockBackendOptions): Promise<MockBackend> {
  const clock = options.clock ?? createMockClock();
  const rng = options.rng ?? Math.random;
  const seed = () => buildSeedGraph(clock);
  const store = await loadGraphStore(mockGraphSchema, { kv: options.kv, seed, log: options.log });
  const ctx: MockContext = { store, clock, rng, seed, dailyGoal: options.dailyGoal ?? (() => SEED_DAILY_GOAL) };

  const latency = createLatency(options.latency ?? defaultLatencyConfig(), {
    rng,
    sleep: options.sleep,
    makeError: () => new RepoError('unavailable'),
  });
  const w = latency.wrap;

  const repositories: Repositories = {
    auth: w(createAuthRepo(ctx)),
    profile: w(createProfileRepo(ctx)),
    catalogue: w(createCatalogueRepo(ctx)),
    shelf: w(createShelfRepo(ctx)),
    reading: w(createReadingRepo(ctx)),
    streak: w(createStreakRepo(ctx)),
    quest: w(createQuestRepo(ctx)),
    inbox: w(createInboxRepo(ctx)),
    race: w(createRaceRepo(ctx)),
    checkpoint: w(createCheckpointRepo(ctx)),
    league: w(createLeagueRepo(ctx)),
    note: w(createNoteRepo(ctx)),
    word: w(createWordRepo(ctx)),
    club: w(createClubRepo(ctx)),
    friend: w(createFriendRepo(ctx)),
    feed: w(createFeedRepo(ctx)),
    exchange: w(createExchangeRepo(ctx)),
    swap: w(createSwapRepo(ctx)),
    chat: w(createChatRepo(ctx)),
    place: w(createPlaceRepo(ctx)),
    seal: w(createSealRepo(ctx)),
    settings: w(createSettingsRepo(ctx)),
  };

  return { repositories, store, clock };
}
