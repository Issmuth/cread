/**
 * Every query key of the Query_Layer, in one module (74.6). Keys are tuples whose first element is the
 * area (one per repository), so a mutation can invalidate a whole area by its root key and the
 * invalidation table (`invalidation.ts`) stays a plain list of keys.
 */
import type { QueryKey } from '@tanstack/react-query';

import type {
  BookId,
  CheckpointId,
  ClubId,
  ContentVariant,
  DrawerId,
  RaceId,
  ReadAlongId,
  ReaderId,
  RequestId,
  SwapId,
} from '@/domain';

/** One area per repository of the Repository_Layer (74.1). */
export const AREAS = [
  'auth',
  'profile',
  'catalogue',
  'shelf',
  'reading',
  'streak',
  'quest',
  'inbox',
  'race',
  'checkpoint',
  'league',
  'note',
  'word',
  'club',
  'friend',
  'feed',
  'exchange',
  'swap',
  'chat',
  'place',
  'seal',
  'settings',
] as const;

export type Area = (typeof AREAS)[number];

export const keys = {
  auth: {
    all: ['auth'],
    deletionSummary: () => ['auth', 'deletionSummary'],
    email: () => ['auth', 'email'],
  },
  profile: {
    all: ['profile'],
    card: () => ['profile', 'card'],
    mine: () => ['profile', 'mine'],
    nameCheck: (trimmed: string) => ['profile', 'nameCheck', trimmed],
  },
  catalogue: {
    all: ['catalogue'],
    book: (id: BookId) => ['catalogue', 'book', id],
    books: (ids: readonly BookId[]) => ['catalogue', 'books', [...ids]],
    detail: (id: BookId) => ['catalogue', 'detail', id],
    firstBookOptions: (variant: ContentVariant) => ['catalogue', 'firstBookOptions', variant],
    featured: (variant: ContentVariant) => ['catalogue', 'featured', variant],
    drawer: (id: DrawerId, variant: ContentVariant) => ['catalogue', 'drawer', id, variant],
    search: (query: string) => ['catalogue', 'search', query],
    bestMatch: (query: string) => ['catalogue', 'bestMatch', query],
    listAll: () => ['catalogue', 'listAll'],
  },
  shelf: {
    all: ['shelf'],
    library: (variant: ContentVariant) => ['shelf', 'library', variant],
  },
  reading: {
    all: ['reading'],
    state: (bookId: BookId) => ['reading', 'state', bookId],
    states: () => ['reading', 'states'],
    today: () => ['reading', 'today'],
    friendsInBook: (bookId: BookId) => ['reading', 'friendsInBook', bookId],
    chapterDone: (bookId: BookId, chapter: number) => ['reading', 'chapterDone', bookId, chapter],
    finished: (bookId: BookId) => ['reading', 'finished', bookId],
    dailyPart: (bookId: BookId) => ['reading', 'dailyPart', bookId],
  },
  streak: {
    all: ['streak'],
    info: () => ['streak', 'info'],
    friend: (readerId: ReaderId) => ['streak', 'friend', readerId],
  },
  quest: {
    all: ['quest'],
    board: () => ['quest', 'board'],
  },
  inbox: {
    all: ['inbox'],
    list: () => ['inbox', 'list'],
    unreadCount: () => ['inbox', 'unreadCount'],
  },
  race: {
    all: ['race'],
    list: () => ['race', 'list'],
    detail: (id: RaceId) => ['race', 'detail', id],
    result: (id: RaceId) => ['race', 'result', id],
  },
  checkpoint: {
    all: ['checkpoint'],
    detail: (id: CheckpointId) => ['checkpoint', 'detail', id],
    forBook: (bookId: BookId) => ['checkpoint', 'forBook', bookId],
    passages: (raceId: RaceId) => ['checkpoint', 'passages', raceId],
    draft: (raceId: RaceId) => ['checkpoint', 'draft', raceId],
  },
  league: {
    all: ['league'],
    standing: () => ['league', 'standing'],
    table: () => ['league', 'table'],
  },
  note: {
    all: ['note'],
    forBook: (bookId: BookId) => ['note', 'forBook', bookId],
  },
  word: {
    all: ['word'],
    dictionary: () => ['word', 'dictionary'],
    lookup: (word: string) => ['word', 'lookup', word],
    saved: () => ['word', 'saved'],
  },
  club: {
    all: ['club'],
    mates: () => ['club', 'mates'],
    mine: () => ['club', 'mine'],
    detail: (id: ClubId) => ['club', 'detail', id],
    open: () => ['club', 'open'],
    readAlong: (id: ReadAlongId) => ['club', 'readAlong', id],
    nextReadAlong: () => ['club', 'nextReadAlong'],
  },
  friend: {
    all: ['friend'],
    list: () => ['friend', 'list'],
    requests: () => ['friend', 'requests'],
    profile: (readerId: ReaderId) => ['friend', 'profile', readerId],
    suggestions: () => ['friend', 'suggestions'],
    search: (query: string) => ['friend', 'search', query],
    blocked: () => ['friend', 'blocked'],
  },
  feed: {
    all: ['feed'],
    list: (limit?: number) => ['feed', 'list', limit ?? null],
  },
  exchange: {
    all: ['exchange'],
    myShelf: () => ['exchange', 'myShelf'],
    browse: () => ['exchange', 'browse'],
    theirShelf: (ownerId: ReaderId) => ['exchange', 'theirShelf', ownerId],
    incoming: () => ['exchange', 'incoming'],
    outgoing: () => ['exchange', 'outgoing'],
    request: (id: RequestId) => ['exchange', 'request', id],
  },
  swap: {
    all: ['swap'],
    list: () => ['swap', 'list'],
    detail: (id: SwapId) => ['swap', 'detail', id],
  },
  chat: {
    all: ['chat'],
    detail: (swapId: SwapId) => ['chat', 'detail', swapId],
    meetPlaces: (swapId: SwapId) => ['chat', 'meetPlaces', swapId],
  },
  place: {
    all: ['place'],
    search: (query: string) => ['place', 'search', query],
    saved: () => ['place', 'saved'],
    clubPlaces: () => ['place', 'clubPlaces'],
  },
  seal: {
    all: ['seal'],
    list: () => ['seal', 'list'],
  },
  settings: {
    all: ['settings'],
    account: () => ['settings', 'account'],
  },
} as const satisfies Record<Area, { readonly all: readonly [Area] } & Record<string, QueryKey | ((...args: never[]) => QueryKey)>>;

/** The root key of every area: invalidating these refreshes every query (a new or ended session). */
export const EVERY_AREA: readonly QueryKey[] = AREAS.map((area) => keys[area].all);
