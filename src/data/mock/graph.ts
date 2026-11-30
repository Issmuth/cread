/**
 * The Mock_Backend's data graph (76.5): everything the mock repositories read and change, kept in
 * memory and saved through `loadGraphStore` (`./persistence.ts`). `buildSeedGraph` in `./seed`
 * builds the Seed_Data graph (77).
 *
 * The graph stores facts, not screen text: values a requirement derives (ranks, counts, Relative_Time,
 * "On your Up next" tags, chapters from pages) are left to the repositories. Records hold reader ids;
 * the repositories join them with `readers` into `ReaderSummary` values.
 *
 * Plain JSON data only (no functions, Maps or Dates), so the graph round-trips through `JSON`.
 */
import type {
  AccountSettings,
  AnswerIndex,
  BookId,
  BookMeta,
  CatalogueBook,
  ChatEntryId,
  Checkpoint,
  CheckpointDraft,
  CheckpointId,
  Club,
  ClubId,
  ClubPlace,
  ContentVariant,
  DictionaryEntry,
  DrawerId,
  FeedEvent,
  FeedItemId,
  FinishedBook,
  FriendRequestId,
  FriendStatus,
  HuntLine,
  HuntLineId,
  InboxItem,
  IndexCard,
  Instant,
  ISODate,
  Kudos,
  MemberStatus,
  Note,
  PageTurnLog,
  PaperBook,
  PaperShelfTag,
  Passage,
  PublicPlace,
  Race,
  RaceId,
  RaceResult,
  ReadAlong,
  ReaderCard,
  ReaderId,
  ReaderStamp,
  ReaderSummary,
  ReadingNowItem,
  ReadingState,
  RequestId,
  SavedPlace,
  SavedWord,
  Seal,
  SealBadge,
  StreakDays,
  StreakState,
  SuggestionReason,
  Swap,
  SwapChat,
  SwapId,
  SwapRequest,
  Weekday
} from '@/domain';

/** The current graph schema version (`GraphSchema.version`). */
export const MOCK_GRAPH_VERSION = 3;

/** A reader: the User or an Other_Reader, with the card fields the Prototype gives. */
export interface ReaderRecord extends ReaderSummary {
  readerNo?: number;
  memberSince?: ISODate;
}

/** The seeded account (21.7, 76.7) and the User's reader card (22.1). */
export interface SeedAccount {
  email: string;
  password: string;
  card: ReaderCard;
}

/** The User's shelves. Up next is a Content_Variant: one list by day, one at night (5.6, 5.7). */
export interface LibraryRecord {
  /** Most recently read first. */
  reading: BookId[];
  /** Oldest first. */
  finished: FinishedBook[];
  upNext: Record<ContentVariant, BookId[]>;
}

/** One line of the "Borrowed before you" card (34.10), by reader id. */
export interface BorrowRecordSeed {
  readerId: ReaderId;
  date: ISODate;
  outcome: { kind: 'finished'; days: number } | { kind: 'stopped'; page: number } | { kind: 'reading'; page: number };
}

/** A friend's card and what the User shares with them (`FRIENDS` in app.js). */
export interface FriendProfileRecord {
  readerId: ReaderId;
  stamps: ReaderStamp[];
  racesWon: { you: number; them: number };
  booksInCommon: number;
  readingNow: ReadingNowItem[];
  paper: { openToSwap: number; tag?: PaperShelfTag };
  seals: SealBadge[];
  sealsPressed: number;
}

/** A row of the Friends_Screen (61.4). */
export interface FriendRowRecord {
  readerId: ReaderId;
  status: FriendStatus;
  readingBookId?: BookId;
}

export interface FriendRequestRecord {
  id: FriendRequestId;
  from: ReaderId;
  at: Instant;
  /** "Friend of Irisftw" on the Friends_Screen request row. */
  friendOf?: ReaderId;
  answer?: 'accepted' | 'declined';
}

export interface SuggestionRecord {
  readerId: ReaderId;
  reason: SuggestionReason;
  requested: boolean;
}

/** A Feed_Item by reader id. */
export interface FeedRecord {
  id: FeedItemId;
  from: ReaderId;
  event: FeedEvent;
  pagesToday?: number;
  at: Instant;
  kudos: Kudos;
}

/** A league row: a reader and their weekly XP. Ranks are derived by sorting (49.5). */
export interface LeagueRowRecord {
  readerId: ReaderId;
  xp: number;
}

/** This week's global ranking: every reader with their weekly XP (UI review: one league, no tiers). */
export interface LeagueRecord {
  weekEndsAt: Instant;
  rows: LeagueRowRecord[];
  /** The week that just closed, until its results card is put away (UI review). */
  lastWeek?: { rank: number; size: number };
}

/** A club member's chapter and status line (52.2); the page is the reader's `ReadingState`. */
export interface ClubMemberRecord {
  readerId: ReaderId;
  chapter: number;
  status: MemberStatus;
}

export interface ClubsRecord {
  all: Club[];
  members: Record<ClubId, ClubMemberRecord[]>;
  /** The clubs the User is in. */
  mine: ClubId[];
  notifyNewNotes: Record<ClubId, boolean>;
}

/** A margin note with its kudos. */
export interface NoteRecord extends Note {
  kudos: Kudos;
}

/** The Note_Screen's opening draft for each place it opens from (`NOTES` in app.js). */
export interface NoteDraftRecord {
  bookId: BookId;
  /** The page the note goes on; unset for the last page. */
  page?: number;
  lastPage?: boolean;
  quote: string;
  text: string;
}

/** A Write_Screen passage and the Prototype's verification result (44.5). */
export interface PassageRecord extends Passage {
  /** The page holding the answer, or null when the question is not found on these pages. */
  foundOn: number | null;
}

export interface CheckpointsRecord {
  all: Checkpoint[];
  /** Checkpoints the User has passed, with the answer given and when (for "Pass one checkpoint", 29.1). */
  answered: { id: CheckpointId; answer: AnswerIndex; right: boolean; at: Instant }[];
  /** The Write_Screen's passages per race (44.2). */
  passages: Record<RaceId, PassageRecord[]>;
  /** The Write_Screen's opening question per race. */
  drafts: Record<RaceId, Omit<CheckpointDraft, 'passage'>>;
}

/** A Swap_Request with the requester's note (59.1). */
export interface SwapRequestRecord extends SwapRequest {
  message?: string;
}

/** A Paper_Shelf owner's counts the Prototype prints (`SHELVES` in app.js). */
export interface PaperOwnerRecord {
  readerId: ReaderId;
  swapsDone: number;
}

/**
 * The opening of a swap chat, played when the Swap is agreed: each entry is placed `afterMin`
 * minutes after the agreement. A proposal's day is the first `weekday` after the agreement day.
 */
export type OpeningChatEntry =
  | { kind: 'message'; from: ReaderId; text: string; afterMin: number }
  | {
      kind: 'proposal';
      from: ReaderId;
      weekday: Weekday;
      time: string;
      place: PublicPlace;
      /** The place's line on the card ("Corner Café, before Night Shift"). */
      note?: string;
      afterMin: number;
    };

/** What agreeing to a seeded Swap_Request opens: the swap number and the chat's opening. */
export interface OpeningSwapRecord {
  requestId: RequestId;
  no: string;
  entries: OpeningChatEntry[];
}

export interface ExchangeRecord {
  paperBooks: PaperBook[];
  /** Open Swap_Requests only. */
  requests: SwapRequestRecord[];
  swaps: Swap[];
  /** The number the next agreed Swap gets ("0007"). */
  nextSwapNo: number;
  owners: PaperOwnerRecord[];
  openings: OpeningSwapRecord[];
}

export interface ChatRecord {
  chats: SwapChat[];
  /** The other member's replies, sent in turn (60.5). */
  replies: string[];
  /** How many replies have been sent, so the next one is `replies[sent % replies.length]`. */
  repliesSent: number;
  /** The other member's answers still being typed, oldest first (60.5, 60.14). */
  pending: PendingChatAnswer[];
}
/**
 * An answer of the other member that arrives at `dueAt` on the Mock_Clock, or once the device clock
 * reaches `releaseAt` (a pinned Mock_Clock never reaches `dueAt`, 76.4); until then the chat shows
 * the typing indicator. `reply` sends the next of `replies`; `agree` agrees to the User's proposal
 * and sets the Meet_Up.
 */
export type PendingChatAnswer =
  | { kind: 'reply'; swapId: SwapId; dueAt: Instant; releaseAt?: Instant }
  | { kind: 'agree'; swapId: SwapId; proposalId: ChatEntryId; dueAt: Instant; releaseAt?: Instant };

export interface PlacesRecord {
  /** The Public_Places a place search can find. */
  venues: PublicPlace[];
  clubPlaces: ClubPlace[];
  saved: SavedPlace[];
}

/** The parts of the quest board the Prototype gives as data (29.1). */
export interface QuestsRecord {
  /** `progress` counts the pages read together on the local day `on`; another day counts from 0. */
  /**
   * The read-together quest: the partner's pages on `on` (`partnerProgress`); the User's are their
   * pages that day, so both count toward the target (UI review). `progress` is the older total.
   */
  readTogether: { partner: ReaderId; progress: number; target: number; on: ISODate; partnerProgress?: number };
}

/** An account created on the device with "Create account" (21.4, 21.14, 76.7). */
export interface DeviceAccountRecord {
  email: string;
  password: string;
}

/** The week's hunt (29.2): 5 Hunt_Lines and the Current_Hunt_Line. */
export interface HuntRecord {
  lines: HuntLine[];
  currentId: HuntLineId;
}

/** XP the User earned at a moment, for "XP earned" today (45.1). */
export interface XpRecord {
  at: Instant;
  xp: number;
}

/** Minutes of active reading on one local day, for Reading_Pace and "Reading time" (27.3, 45.1). */
export interface ActiveMinutesRecord {
  date: ISODate;
  minutes: number;
}

/** Values the Prototype prints that the graph does not hold the history for (61.1). */
export interface UserTotalsRecord {
  pagesRead: number;
  checkpointsPassedPct: number;
}

export interface MockGraph {
  account: SeedAccount;
  deviceAccounts: DeviceAccountRecord[];
  /** The email of the account last signed in on the device, or null before any sign-in. */
  signedInEmail: string | null;
  /** An email changed on the Account_Screen whose confirmation link has not been used (UI review). */
  unconfirmedEmail?: string;
  userId: ReaderId;
  readers: ReaderRecord[];
  /** Lower-case reader names the Name_Check reports as taken (22.4). */
  takenNames: string[];
  blocked: ReaderId[];

  books: BookMeta[];
  catalogue: CatalogueBook[];
  firstBooks: Record<ContentVariant, BookId[]>;
  drawers: Partial<Record<DrawerId, Record<ContentVariant, IndexCard[]>>>;
  borrowHistory: Partial<Record<BookId, BorrowRecordSeed[]>>;

  library: LibraryRecord;
  /** The User's place in each book. */
  reading: ReadingState[];
  /** Other_Readers' places, by reader. */
  readerReading: Record<ReaderId, ReadingState[]>;
  pageLog: PageTurnLog[];
  activeMinutes: ActiveMinutesRecord[];
  /** The day the User took each book onto the Reading shelf ("Borrowed 30 Mar 2027", 45.6). */
  borrowedOn: Partial<Record<BookId, ISODate>>;
  xpLog: XpRecord[];
  hunt: HuntRecord;

  streak: StreakState;
  /** Other_Readers' Lit_Days and frozen days, for the Friend_Streak and friend statuses. */
  readerDays: Record<ReaderId, StreakDays>;

  friendships: [ReaderId, ReaderId][];
  friendRows: FriendRowRecord[];
  friendProfiles: FriendProfileRecord[];
  friendRequests: FriendRequestRecord[];
  suggestions: SuggestionRecord[];

  inbox: InboxItem[];
  feed: FeedRecord[];

  races: Race[];
  raceResults: RaceResult[];
  league: LeagueRecord;

  clubs: ClubsRecord;
  readAlongs: ReadAlong[];

  notes: NoteRecord[];
  noteDrafts: Record<'club' | 'book' | 'lastPage', NoteDraftRecord>;

  checkpoints: CheckpointsRecord;

  dictionary: DictionaryEntry[];
  savedWords: SavedWord[];

  exchange: ExchangeRecord;
  chat: ChatRecord;
  places: PlacesRecord;

  seals: Seal[];
  settings: AccountSettings;
  quests: QuestsRecord;
  totals: UserTotalsRecord;
}
