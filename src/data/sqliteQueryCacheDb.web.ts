/** The web build keeps the offline copy in memory: expo-sqlite's web worker is not set up there (see `sqliteKeyValueStore.web.ts`). */
import { createMemoryQueryCacheDb, type QueryCacheDb } from './queryCacheDb';

export const appQueryCacheDb: QueryCacheDb = createMemoryQueryCacheDb();
