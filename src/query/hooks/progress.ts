/** Streaks and freezes, quests and hunts, inbox, league and seals. */
import type { HuntLineId, InboxItem, InboxItemId, League, LeagueStanding, QuestBoard, ReaderId, Seal, StreakInfo } from '@/domain';

import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

// streak

export function useStreak(options?: Opts<StreakInfo>) {
  return useRepoQuery(keys.streak.info(), (r) => r.streak.getStreak(), options);
}

export function useFriendStreak(readerId: ReaderId, options?: Opts<number>) {
  return useRepoQuery(keys.streak.friend(readerId), (r) => r.streak.friendStreak(readerId), options);
}

export function useSpendFreezeMutation() {
  return useRepoMutation('streak.spendFreeze', (r, _: void) => r.streak.spendFreeze());
}

export function useBuyFreezeMutation() {
  return useRepoMutation('streak.buyFreeze', (r, _: void) => r.streak.buyFreeze());
}

// quests

export function useQuestBoard(options?: Opts<QuestBoard>) {
  return useRepoQuery(keys.quest.board(), (r) => r.quest.getBoard(), options);
}

export function useMarkHuntLineFoundMutation() {
  return useRepoMutation('quest.markHuntLineFound', (r, id: HuntLineId) => r.quest.markHuntLineFound(id));
}

// inbox

export function useInbox(options?: Opts<InboxItem[]>) {
  return useRepoQuery(keys.inbox.list(), (r) => r.inbox.list(), options);
}

export function useInboxUnreadCount(options?: Opts<number>) {
  return useRepoQuery(keys.inbox.unreadCount(), (r) => r.inbox.unreadCount(), options);
}

export function useMarkInboxReadMutation() {
  return useRepoMutation('inbox.markRead', (r, ids: readonly InboxItemId[]) => r.inbox.markRead(ids));
}

// league

export function useLeagueStanding(options?: Opts<LeagueStanding>) {
  return useRepoQuery(keys.league.standing(), (r) => r.league.getStanding(), options);
}

export function useLeague(options?: Opts<League>) {
  return useRepoQuery(keys.league.table(), (r) => r.league.getLeague(), options);
}

export function useDismissWeekResultMutation() {
  return useRepoMutation('league.dismissWeekResult', (r, _: void) => r.league.dismissWeekResult());
}

// seals

export function useSeals(options?: Opts<Seal[]>) {
  return useRepoQuery(keys.seal.list(), (r) => r.seal.list(), options);
}
