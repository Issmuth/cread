/**
 * The Contract_Suite against the Reference_Implementation (backend Requirement 35.2): every interface's
 * cases on a fresh Mock_Backend at the Demo_Date. The backend runs the same cases through its
 * Client_Adapter.
 */
import { DEMO_NOW } from '../../../jest/demoDate';

import { createMemoryKeyValueStore } from '@/data/keyValueStore';
import { describeBackendContract } from '@/data/repositories/contract';
import { rng } from '@/engines/rng';

import { createPinnedClock } from './clock';
import { createMockBackend } from './createMockBackend';
import { TEST_LATENCY } from './latency';

describeBackendContract('Mock_Backend', async () => {
  const backend = await createMockBackend({
    kv: createMemoryKeyValueStore(),
    clock: createPinnedClock(DEMO_NOW),
    latency: TEST_LATENCY,
    rng: rng(7),
  });
  return backend.repositories;
});
