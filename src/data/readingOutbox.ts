/**
 * Reading kept on the phone while offline (UI review): page turns, reading positions and finished books
 * that could not reach the Cread_API wait here, under the signed-in account, in the order they happened,
 * until the Query_Layer sends them (`src/query/outbox.ts`). A page turn keeps when it was read, so its
 * pages count on that day.
 *
 * The SQLite implementation is `sqliteReadingOutbox.ts`; the web build keeps it in memory.
 */
import type { BookId, Instant } from '@/domain';

export type OutboxKind = 'turn' | 'position' | 'finished';

/** One action waiting for the server. */
export interface OutboxRow {
  /** Increasing: the order the actions happened in. */
  readonly id: number;
  readonly kind: OutboxKind;
  readonly bookId: BookId;
  /** The Canonical_Page of a turn, the character offset of a position; 0 for a finished book. */
  readonly value: number;
  /** When it happened, on the app's clock. */
  readonly at: Instant;
}

export type NewOutboxRow = Omit<OutboxRow, 'id'>;

export interface ReadingOutboxDb {
  /** The account's waiting actions, oldest first. */
  list(owner: string): OutboxRow[];
  /** Adds an action; a position replaces the book's earlier waiting position, as only the last one matters. */
  add(owner: string, row: NewOutboxRow): void;
  /** Forgets sent actions. */
  remove(owner: string, ids: readonly number[]): void;
  /** Forgets every action of every account but `keep` (all of them for null). */
  clearExcept(keep: string | null): void;
}

/** An in-memory ReadingOutboxDb, for tests and the web build. */
export function createMemoryReadingOutbox(): ReadingOutboxDb {
  let rows: (OutboxRow & { readonly owner: string })[] = [];
  let next = 1;
  return {
    list: (owner) => rows.filter((r) => r.owner === owner).map(({ owner: _, ...r }) => r),
    add: (owner, row) => {
      if (row.kind === 'position') rows = rows.filter((r) => !(r.owner === owner && r.kind === 'position' && r.bookId === row.bookId));
      rows.push({ ...row, owner, id: next++ });
    },
    remove: (owner, ids) => {
      const gone = new Set(ids);
      rows = rows.filter((r) => r.owner !== owner || !gone.has(r.id));
    },
    clearExcept: (keep) => {
      rows = rows.filter((r) => r.owner === keep);
    },
  };
}
