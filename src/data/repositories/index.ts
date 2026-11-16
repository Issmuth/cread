/**
 * The Repository_Layer (74.1): one typed interface per area of server-shaped data. Every method returns a
 * Promise and rejects with a `RepoError` carrying a code (74.3); any call may reject `unavailable`, and the
 * other codes are named on the methods that use them. Requests and responses are the `@/domain` types (74.2).
 *
 * The contract-suite helpers live in `./contract` and are imported by tests only.
 */
import type { AuthRepo } from './AuthRepo';
import type { CatalogueRepo } from './CatalogueRepo';
import type { ChatRepo } from './ChatRepo';
import type { CheckpointRepo } from './CheckpointRepo';
import type { ClubRepo } from './ClubRepo';
import type { ExchangeRepo } from './ExchangeRepo';
import type { FeedRepo } from './FeedRepo';
import type { FriendRepo } from './FriendRepo';
import type { InboxRepo } from './InboxRepo';
import type { LeagueRepo } from './LeagueRepo';
import type { NoteRepo } from './NoteRepo';
import type { PlaceRepo } from './PlaceRepo';
import type { ProfileRepo } from './ProfileRepo';
import type { QuestRepo } from './QuestRepo';
import type { RaceRepo } from './RaceRepo';
import type { ReadingRepo } from './ReadingRepo';
import type { SealRepo } from './SealRepo';
import type { SettingsRepo } from './SettingsRepo';
import type { ShelfRepo } from './ShelfRepo';
import type { StreakRepo } from './StreakRepo';
import type { SwapRepo } from './SwapRepo';
import type { WordRepo } from './WordRepo';

export { isRepoError, isRepoErrorCode, REPO_ERROR_CODES, RepoError, type RepoErrorCode } from './errors';
export type {
  AuthRepo,
  CatalogueRepo,
  ChatRepo,
  CheckpointRepo,
  ClubRepo,
  ExchangeRepo,
  FeedRepo,
  FriendRepo,
  InboxRepo,
  LeagueRepo,
  NoteRepo,
  PlaceRepo,
  ProfileRepo,
  QuestRepo,
  RaceRepo,
  ReadingRepo,
  SealRepo,
  SettingsRepo,
  ShelfRepo,
  StreakRepo,
  SwapRepo,
  WordRepo,
};

/** One implementation of every interface, as the registry hands them out (74.4). */
export interface Repositories {
  auth: AuthRepo;
  profile: ProfileRepo;
  catalogue: CatalogueRepo;
  shelf: ShelfRepo;
  reading: ReadingRepo;
  streak: StreakRepo;
  quest: QuestRepo;
  inbox: InboxRepo;
  race: RaceRepo;
  checkpoint: CheckpointRepo;
  league: LeagueRepo;
  note: NoteRepo;
  word: WordRepo;
  club: ClubRepo;
  friend: FriendRepo;
  feed: FeedRepo;
  exchange: ExchangeRepo;
  swap: SwapRepo;
  chat: ChatRepo;
  place: PlaceRepo;
  seal: SealRepo;
  settings: SettingsRepo;
}

export type RepoName = keyof Repositories;
