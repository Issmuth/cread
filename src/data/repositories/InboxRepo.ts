import type { InboxItem, InboxItemId } from '@/domain';

/**
 * The inbox (Requirement 30). Answering an item in place goes through the repository of its subject:
 * `RaceRepo.join`, `FriendRepo.answerRequest` and `ExchangeRepo.answer`.
 */
export interface InboxRepo {
  /** Every Inbox_Item, newest first by creation time (30.1). */
  list(): Promise<InboxItem[]>;
  /** The number of Unread_Items (27.1, 30.7). */
  unreadCount(): Promise<number>;
  /** Marks the listed items read (30.6). Unknown ids are ignored. */
  markRead(ids: readonly InboxItemId[]): Promise<void>;
}
