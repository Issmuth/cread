/** The web build keeps the reading outbox in memory, as it does the offline copy (`sqliteQueryCacheDb.web.ts`). */
import { createMemoryReadingOutbox, type ReadingOutboxDb } from './readingOutbox';

export const appReadingOutbox: ReadingOutboxDb = createMemoryReadingOutbox();
