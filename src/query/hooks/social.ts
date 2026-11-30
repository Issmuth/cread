/** Clubs and read-alongs, friends, and the feed's nudges (kudos are in `./feed`). */
import type {
  ISODate,
  BlockedReader,
  Club,
  ClubDetail,
  ClubId,
  FeedItem,
  FriendListItem,
  FriendProfile,
  FriendRequest,
  FriendRequestId,
  NewClub,
  Nudge,
  ReadAlong,
  ReadAlongId,
  ReaderId,
  ReaderSuggestion,
  ReaderSummary,
} from '@/domain';

import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

// clubs and read-alongs

export function useMyClubs(options?: Opts<Club[]>) {
  return useRepoQuery(keys.club.mine(), (r) => r.club.listMine(), options);
}

export function useClub(id: ClubId, options?: Opts<ClubDetail>) {
  return useRepoQuery(keys.club.detail(id), (r) => r.club.get(id), options);
}

export function useOpenClubs(options?: Opts<Club[]>) {
  return useRepoQuery(keys.club.open(), (r) => r.club.listOpen(), options);
}

export function useReadAlong(id: ReadAlongId, options?: Opts<ReadAlong>) {
  return useRepoQuery(keys.club.readAlong(id), (r) => r.club.getReadAlong(id), options);
}

export function useNextReadAlong(options?: Opts<ReadAlong | null>) {
  return useRepoQuery(keys.club.nextReadAlong(), (r) => r.club.nextReadAlong(), options);
}

export function useJoinClubMutation() {
  return useRepoMutation('club.join', (r, id: ClubId) => r.club.join(id));
}

export function useLeaveClubMutation() {
  return useRepoMutation('club.leave', (r, id: ClubId) => r.club.leave(id));
}

export function useCreateClubMutation() {
  return useRepoMutation('club.create', (r, club: NewClub) => r.club.create(club));
}

export function useSetClubNotifyMutation() {
  return useRepoMutation('club.setNotifyNewNotes', (r, v: { readonly id: ClubId; readonly on: boolean }) =>
    r.club.setNotifyNewNotes(v.id, v.on),
  );
}

export function useJoinReadAlongMutation() {
  return useRepoMutation('club.joinReadAlong', (r, id: ReadAlongId) => r.club.joinReadAlong(id));
}

export function useClubMates(options?: Opts<ReaderSummary[]>) {
  return useRepoQuery(keys.club.mates(), (r) => r.club.mates(), options);
}

export function useMarkEntryReadMutation() {
  return useRepoMutation('club.markEntryRead', (r, v: { readonly id: ReadAlongId; readonly date: ISODate }) =>
    r.club.markEntryRead(v.id, v.date),
  );
}

// friends

export function useFriends(options?: Opts<FriendListItem[]>) {
  return useRepoQuery(keys.friend.list(), (r) => r.friend.list(), options);
}

export function useFriendRequests(options?: Opts<FriendRequest[]>) {
  return useRepoQuery(keys.friend.requests(), (r) => r.friend.requests(), options);
}

export function useFriendProfile(readerId: ReaderId, options?: Opts<FriendProfile>) {
  return useRepoQuery(keys.friend.profile(readerId), (r) => r.friend.profile(readerId), options);
}

export function useReaderSuggestions(options?: Opts<ReaderSuggestion[]>) {
  return useRepoQuery(keys.friend.suggestions(), (r) => r.friend.suggestions(), options);
}

export function useReaderSearch(query: string, options?: Opts<ReaderSummary[]>) {
  return useRepoQuery(keys.friend.search(query), (r) => r.friend.searchReaders(query), options);
}

export function useBlockedReaders(options?: Opts<BlockedReader[]>) {
  return useRepoQuery(keys.friend.blocked(), (r) => r.friend.blocked(), options);
}

export function useAnswerFriendRequestMutation() {
  return useRepoMutation('friend.answerRequest', (r, v: { readonly id: FriendRequestId; readonly accept: boolean }) =>
    r.friend.answerRequest(v.id, v.accept),
  );
}

export function useSendFriendRequestMutation() {
  return useRepoMutation('friend.sendRequest', (r, readerId: ReaderId) => r.friend.sendRequest(readerId));
}

export function useRemoveFriendMutation() {
  return useRepoMutation('friend.remove', (r, readerId: ReaderId) => r.friend.remove(readerId));
}

export function useReportReaderMutation() {
  return useRepoMutation('friend.report', (r, readerId: ReaderId) => r.friend.report(readerId));
}

export function useBlockReaderMutation() {
  return useRepoMutation('friend.block', (r, readerId: ReaderId) => r.friend.block(readerId));
}

export function useUnblockReaderMutation() {
  return useRepoMutation('friend.unblock', (r, readerId: ReaderId) => r.friend.unblock(readerId));
}

export function useCreateInviteLinkMutation() {
  return useRepoMutation('friend.createInviteLink', (r, _: void) => r.friend.createInviteLink());
}

// feed

export function useFeed(limit?: number, options?: Opts<FeedItem[]>) {
  return useRepoQuery(keys.feed.list(limit), (r) => r.feed.list(limit), options);
}

export function useNudgeMutation() {
  return useRepoMutation('feed.nudge', (r, nudge: Nudge) => r.feed.nudge(nudge));
}
