import type {
  BlockedReader,
  FriendListItem,
  FriendProfile,
  FriendRequest,
  FriendRequestId,
  ReaderId,
  ReaderSuggestion,
  ReaderSummary,
} from '@/domain';

/** Friends, requests, suggestions, reports and blocks (Requirements 53, 55, 61, 65.5, 65.6, 80.5). */
export interface FriendRepo {
  list(): Promise<FriendListItem[]>;
  /** Friend requests to the User, open and answered (61.4, 30.9). */
  requests(): Promise<FriendRequest[]>;
  /** "Accept" or "Decline" (61.4, 61.5, 30.4). Rejects `conflict` for a request already answered. */
  answerRequest(id: FriendRequestId, accept: boolean): Promise<FriendRequest>;
  /** The Friend_Screen (55.1). Rejects `not_found` for an unknown reader. */
  profile(readerId: ReaderId): Promise<FriendProfile>;
  /** "Readers you may know" (53.1). */
  suggestions(): Promise<ReaderSuggestion[]>;
  /** Readers whose names contain the query, ignoring case (53.2). */
  searchReaders(query: string): Promise<ReaderSummary[]>;
  /** "Add friend" (52.2, 53.1). */
  sendRequest(readerId: ReaderId): Promise<void>;
  /** "Remove from friends" (55.5). */
  remove(readerId: ReaderId): Promise<void>;
  /** "Report {name}" (55.5, 60.16). */
  report(readerId: ReaderId): Promise<void>;
  /** "Block {name}": adds the reader to the blocked readers and calls off any swap with them (55.6, 60.17). */
  block(readerId: ReaderId): Promise<void>;
  /** "Unblock" (65.6). */
  unblock(readerId: ReaderId): Promise<void>;
  /** The Account_Screen's blocked readers (65.5). */
  blocked(): Promise<BlockedReader[]>;
  /** A new invite link `cread://invite/{code}` for "Invite by link", "Invite a reader" and "Copy my invite link" (80.5). */
  createInviteLink(): Promise<string>;
}
